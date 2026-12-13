"use client";

// The demo's shared state: one store the customer portal, the routing desk and
// the partner workspace all read and write, kept in localStorage and synced
// across tabs. Phase 2 replaces this module with server actions over a
// database (the plan), so every screen talks to it through these actions only.

import { useSyncExternalStore } from "react";
import { todayIso } from "./dates";
import type { Locale } from "./i18n";
import { estimate, garmentByLabel } from "./pricing";
import type { Candidate } from "./routing";
import { PARTNERS, CUSTOMERS, seedJobs } from "./seed";
import { stageFromMos } from "./stages";
import type { Actor, Job, Method, Partner, Stage } from "./types";

const KEY = "prosper-network-v2";

export type NetworkState = {
  version: 1;
  jobs: Job[];
  partners: Partner[];
  locale: Locale;
  nextNumber: number;
};

function seedState(): NetworkState {
  return {
    version: 1,
    jobs: seedJobs(),
    partners: structuredClone(PARTNERS),
    locale: "en",
    nextNumber: 1043,
  };
}

const SERVER_STATE = seedState();
let state: NetworkState | null = null;
const listeners = new Set<() => void>();

function load(): NetworkState {
  if (typeof window === "undefined") return SERVER_STATE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as NetworkState;
      if (parsed.version === 1 && Array.isArray(parsed.jobs)) return parsed;
    }
  } catch {
    // fall through to a fresh seed
  }
  return seedState();
}

function current(): NetworkState {
  if (!state) state = load();
  return state;
}

function commit(next: NetworkState) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // private mode or full: the session still works in memory
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = load();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useNetwork(): NetworkState {
  return useSyncExternalStore(subscribe, current, () => SERVER_STATE);
}

// ---------- actions ----------

const CUSTOMER_TEXT: Partial<Record<Stage, string>> = {
  scheduled: "cust.scheduled",
  blanks: "cust.prepping",
  printing: "cust.onPress",
  qc: "cust.qc",
  packed: "cust.packing",
  shipped: "cust.shipped",
  delivered: "cust.delivered",
};

function now() {
  return new Date().toISOString();
}

function updateJob(id: string, fn: (j: Job, s: NetworkState) => Job, partnersFn?: (p: Partner[], j: Job) => Partner[]) {
  const s = current();
  const job = s.jobs.find((j) => j.id === id);
  if (!job) return;
  const nextJob = fn(structuredClone(job), s);
  commit({
    ...s,
    jobs: s.jobs.map((j) => (j.id === id ? nextJob : j)),
    partners: partnersFn ? partnersFn(s.partners, job) : s.partners,
  });
}

function event(by: Actor, text: string, customerText?: string) {
  return { at: now(), by, text, customerText };
}

export function submitJob(input: {
  customerId: string;
  title: string;
  garment: string;
  method: Method;
  colors: number;
  qty: number;
  dueDate: string;
  shipTo: string;
  notes?: string;
}): string {
  const s = current();
  const c = CUSTOMERS.find((x) => x.id === input.customerId);
  const n = s.nextNumber;
  const est = estimate(input);
  const job: Job = {
    id: `pn-${n}`,
    number: `PN-${n}`,
    customerId: input.customerId,
    customerName: c?.name ?? input.customerId,
    title: input.title,
    garment: input.garment,
    method: input.method,
    colors: input.method === "screen" ? input.colors : 0,
    qty: input.qty,
    dueDate: input.dueDate,
    shipTo: input.shipTo,
    notes: input.notes,
    createdAt: now(),
    pricePerPiece: est.pricePerPiece,
    blankCostPerPiece: garmentByLabel(input.garment)?.blank ?? 3,
    stage: "requested",
    route: { kind: "unrouted" },
    declinedBy: [],
    events: [event("customer", "Order placed in the portal", "cust.placed")],
  };
  commit({ ...s, jobs: [job, ...s.jobs], nextNumber: n + 1 });
  return job.id;
}

export function routeInhouse(jobId: string) {
  updateJob(jobId, (j) => {
    j.route = { kind: "inhouse", mosStatus: "DATA ENTRY" };
    j.stage = "scheduled";
    j.events.push(event("prosper", "Routed in-house · waiting on MOS order entry", "cust.scheduled"));
    return j;
  });
}

export function offerToPartner(jobId: string, c: Candidate, partner: Partner) {
  updateJob(jobId, (j) => {
    j.route = {
      kind: "partner",
      partnerId: partner.id,
      offer: "offered",
      payoutPerPiece: c.printPerPiece,
      setupFee: c.setup,
      fulfillment: c.fulfillment ?? "via_prosper_qc",
      paid: false,
    };
    j.stage = "offered";
    j.events.push(
      event(
        "prosper",
        `Offered to ${partner.name} at $${c.printPerPiece.toFixed(2)}/pc${c.fulfillment === "blind_drop" ? " · blind drop" : " · via Prosper QC"}`,
        "cust.scheduling",
      ),
    );
    return j;
  });
}

/** Take an offer back (or reroute an unaccepted one). */
export function withdrawOffer(jobId: string) {
  updateJob(jobId, (j) => {
    j.route = { kind: "unrouted" };
    j.stage = "requested";
    j.events.push(event("prosper", "Offer withdrawn · back to routing"));
    return j;
  });
}

export function partnerRespond(jobId: string, accept: boolean) {
  updateJob(
    jobId,
    (j, s) => {
      if (j.route.kind !== "partner") return j;
      const name = s.partners.find((p) => p.id === (j.route as { partnerId: string }).partnerId)?.name ?? "Partner";
      if (accept) {
        j.route.offer = "accepted";
        j.stage = "scheduled";
        j.events.push(event("partner", `${name} accepted`, "cust.scheduled"));
      } else {
        j.declinedBy.push(j.route.partnerId);
        j.route = { kind: "unrouted" };
        j.stage = "requested";
        j.events.push(event("partner", `${name} declined · back to routing`));
      }
      return j;
    },
    (partners, j) =>
      accept && j.route.kind === "partner"
        ? partners.map((p) => (p.id === (j.route as { partnerId: string }).partnerId ? { ...p, queuedPieces: p.queuedPieces + j.qty } : p))
        : partners,
  );
}

const LEAVES_PARTNER_QUEUE: Stage[] = ["qc", "shipped"];

export function advance(jobId: string, to: Stage, by: Actor, opts: { tracking?: string; text?: string } = {}) {
  updateJob(
    jobId,
    (j) => {
      j.stage = to;
      if (opts.tracking) j.tracking = opts.tracking;
      j.events.push(event(by, opts.text ?? `Moved to ${to}`, CUSTOMER_TEXT[to]));
      return j;
    },
    (partners, j) =>
      j.route.kind === "partner" && LEAVES_PARTNER_QUEUE.includes(to) && !LEAVES_PARTNER_QUEUE.includes(j.stage)
        ? partners.map((p) =>
            p.id === (j.route as { partnerId: string }).partnerId
              ? { ...p, queuedPieces: Math.max(0, p.queuedPieces - j.qty) }
              : p,
          )
        : partners,
  );
}

/** In-house: MOS's production status drives the stage. */
export function setMosStatus(jobId: string, status: string, mosOrder?: string) {
  updateJob(jobId, (j) => {
    if (j.route.kind !== "inhouse") return j;
    j.route.mosStatus = status;
    if (mosOrder) j.route.mosOrder = mosOrder;
    const to = stageFromMos(status);
    const changed = to !== j.stage;
    j.stage = to;
    j.events.push(event("mos", `MOS${j.route.mosOrder ? ` ${j.route.mosOrder}` : ""}: ${status}`, changed ? CUSTOMER_TEXT[to] : undefined));
    return j;
  });
}

export function markPaid(jobId: string) {
  updateJob(jobId, (j) => {
    if (j.route.kind === "partner") j.route.paid = true;
    j.events.push(event("prosper", "Partner payout sent"));
    return j;
  });
}

export function setLocale(locale: Locale) {
  commit({ ...current(), locale });
}

export function resetDemo() {
  commit({ ...seedState(), locale: current().locale });
}

export { todayIso };
