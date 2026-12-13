// The routing engine: for one job, who can make it, what it costs, when it
// lands, and who Prosper should give it to. Pure and deterministic, so the
// recommendation can be explained line by line and tested.
//
// Policy (in this order):
//  1. Hard blockers make a candidate ineligible: method not run, too many
//     colors, below their minimum, lands after the due date, partner paused,
//     or the partner already declined this job.
//  2. Eligible candidates are scored 0–100: margin 40, on-time history 25,
//     schedule slack 20, QC pass rate 15.
//  3. In-house first: the plant gets +6 while it can make the date, because a
//     full press is cheaper than a partner's margin. Probation partners −5.
//  4. A partner job ships blind (straight to the customer on Prosper labels)
//     only from a preferred partner with ≥ 97% QC pass. Everyone else ships
//     to Prosper for QC first, which adds handling and transit.

import { addDays, addWorkdays, daysBetween } from "./dates";
import { printCost, QC_HANDLING_PER_PIECE, round2 } from "./pricing";
import type { Fulfillment, Job, Partner, Plant } from "./types";

export const WEIGHTS = { margin: 40, onTime: 25, slack: 20, quality: 15 } as const;
export const INHOUSE_BONUS = 6;
export const PROBATION_PENALTY = 5;
/** Margin % that earns the full margin score. */
export const TARGET_MARGIN = 0.3;
/** Days of slack that earn the full slack score. */
export const TARGET_SLACK = 7;

const TRANSIT_DAYS: Record<Partner["region"] | "plant", number> = {
  plant: 3, // Tijuana → US customer, incl. border crossing
  MX: 4,
  "US-West": 3,
  "US-Central": 3,
  "US-East": 4,
};
/** Extra days when a partner job comes back through Prosper QC. */
const QC_LOOP_DAYS = 3;

export type Candidate = {
  id: string; // "plant" or a partner id
  kind: "inhouse" | "partner";
  name: string;
  eligible: boolean;
  /** Runs the method at all. When false the money figures mean nothing. */
  capable: boolean;
  blockers: string[];
  reasons: string[];
  fulfillment?: Fulfillment;
  /** Prosper's cost to make and deliver it, garments included. */
  cost: number;
  printPerPiece: number;
  setup: number;
  revenue: number;
  margin: number;
  marginPct: number;
  readyDate: string;
  arrivalDate: string;
  slackDays: number;
  score: number;
};

export type RoutingResult = {
  candidates: Candidate[]; // eligible first, best score first
  recommended?: Candidate;
};

function revenueOf(job: Job) {
  return round2(job.pricePerPiece * job.qty);
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function scoreOf(marginPct: number, onTime: number, slackDays: number, qcPass: number) {
  return (
    WEIGHTS.margin * clamp01(marginPct / TARGET_MARGIN) +
    WEIGHTS.onTime * clamp01(onTime) +
    WEIGHTS.slack * clamp01(slackDays / TARGET_SLACK) +
    WEIGHTS.quality * clamp01(qcPass)
  );
}

export function plantCandidate(job: Job, plant: Plant, today: string): Candidate {
  const blockers: string[] = [];
  const reasons: string[] = [];
  const base = plant.costs[job.method];
  if (!plant.methods.includes(job.method) || base === undefined) {
    blockers.push(`Plant doesn't run ${job.method}`);
  }
  const capable = blockers.length === 0;
  if (capable && job.method === "screen" && job.colors > plant.maxColors) {
    blockers.push(`${job.colors} colors > plant max ${plant.maxColors}`);
  }
  const queueDays = (plant.queuedPieces + job.qty) / plant.dailyCapacity;
  const readyDate = addWorkdays(today, plant.baseLeadDays + queueDays);
  const arrivalDate = addDays(readyDate, TRANSIT_DAYS.plant);
  const slackDays = daysBetween(arrivalDate, job.dueDate);
  if (slackDays < 0) blockers.push(`Lands ${-slackDays}d after due date (queue ${queueDays.toFixed(1)} days)`);

  const printPerPiece = printCost(base ?? 0, job.method, job.colors);
  const setup = job.method === "screen" ? plant.setupPerColor * job.colors : 0;
  const cost = round2(
    (job.blankCostPerPiece + printPerPiece + plant.freightPerPiece) * job.qty + setup,
  );
  const revenue = revenueOf(job);
  const margin = round2(revenue - cost);
  const marginPct = revenue ? margin / revenue : 0;
  const eligible = blockers.length === 0;
  let score = eligible ? scoreOf(marginPct, plant.onTime, slackDays, plant.qcPass) : 0;
  if (eligible) {
    score += INHOUSE_BONUS;
    reasons.push(`In-house first (+${INHOUSE_BONUS}): plant queue is ${queueDays.toFixed(1)} working days`);
  }
  reasons.push(`MOS: ${plant.queuedOrders} orders · ${plant.queuedPieces.toLocaleString()} pcs on SCHEDULING`);
  return {
    id: "plant",
    kind: "inhouse",
    name: plant.name,
    eligible,
    capable,
    blockers,
    reasons,
    cost,
    printPerPiece,
    setup,
    revenue,
    margin,
    marginPct,
    readyDate,
    arrivalDate,
    slackDays,
    score: Math.round(score),
  };
}

export function fulfillmentFor(partner: Partner): Fulfillment {
  return partner.tier === "preferred" && partner.qcPass >= 0.97 ? "blind_drop" : "via_prosper_qc";
}

export function partnerCandidate(job: Job, partner: Partner, today: string): Candidate {
  const blockers: string[] = [];
  const reasons: string[] = [];
  const base = partner.rates[job.method];
  if (partner.tier === "paused") blockers.push("Partner is paused");
  if (job.declinedBy.includes(partner.id)) blockers.push("Declined this job");
  if (!partner.methods.includes(job.method) || base === undefined) {
    blockers.push(`Doesn't run ${job.method}`);
  }
  const capable = partner.methods.includes(job.method) && base !== undefined;
  if (capable && job.method === "screen" && job.colors > partner.maxColors) {
    blockers.push(`${job.colors} colors > their max ${partner.maxColors}`);
  }
  if (job.qty < partner.minQty) blockers.push(`Below their ${partner.minQty.toLocaleString()} pc minimum`);

  const fulfillment = fulfillmentFor(partner);
  const queueDays = (partner.queuedPieces + job.qty) / partner.dailyCapacity;
  const readyDate = addWorkdays(today, partner.baseLeadDays + queueDays);
  const transit = TRANSIT_DAYS[partner.region] + (fulfillment === "via_prosper_qc" ? QC_LOOP_DAYS : 0);
  const arrivalDate = addDays(readyDate, transit);
  const slackDays = daysBetween(arrivalDate, job.dueDate);
  if (slackDays < 0) blockers.push(`Lands ${-slackDays}d after due date`);

  const printPerPiece = printCost(base ?? 0, job.method, job.colors);
  const setup = job.method === "screen" ? partner.setupPerColor * job.colors : 0;
  const handling = fulfillment === "via_prosper_qc" ? QC_HANDLING_PER_PIECE : 0;
  const cost = round2(
    (job.blankCostPerPiece + printPerPiece + partner.freightPerPiece + handling) * job.qty + setup,
  );
  const revenue = revenueOf(job);
  const margin = round2(revenue - cost);
  const marginPct = revenue ? margin / revenue : 0;
  const eligible = blockers.length === 0;
  let score = eligible ? scoreOf(marginPct, partner.onTime, slackDays, partner.qcPass) : 0;
  if (eligible && partner.tier === "probation") {
    score -= PROBATION_PENALTY;
    reasons.push(`Probation (−${PROBATION_PENALTY})`);
  }
  reasons.push(
    fulfillment === "blind_drop"
      ? "Blind drop: ships to customer on Prosper labels"
      : `Via Prosper QC: +${QC_LOOP_DAYS}d, +$${QC_HANDLING_PER_PIECE.toFixed(2)}/pc handling`,
  );
  reasons.push(
    `${Math.round(partner.onTime * 100)}% on time · ${Math.round(partner.qcPass * 100)}% QC pass · ${partner.jobsCompleted} jobs`,
  );
  return {
    id: partner.id,
    kind: "partner",
    name: partner.name,
    eligible,
    capable,
    blockers,
    reasons,
    fulfillment,
    cost,
    printPerPiece,
    setup,
    revenue,
    margin,
    marginPct,
    readyDate,
    arrivalDate,
    slackDays,
    score: Math.max(0, Math.round(score)),
  };
}

export function routeJob(job: Job, plant: Plant, partners: Partner[], today: string): RoutingResult {
  const candidates = [
    plantCandidate(job, plant, today),
    ...partners.map((p) => partnerCandidate(job, p, today)),
  ].sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return b.margin - a.margin;
  });
  const recommended = candidates.find((c) => c.eligible);
  return { candidates, recommended };
}
