// One internal stage, three audiences.
//
// - Customer: the portal's Plan › Prep › Print › Ship › Done steps, in plain
//   words. The same steps whether Prosper or a partner makes it.
// - Partner: what they do next.
// - MOS: in-house jobs take their stage from MOS's production status (the
//   same table the customer portal's order record uses, DESIGN.md rule 10).

import type { Fulfillment, Job, Stage } from "./types";

export type Step = "plan" | "prep" | "print" | "ship" | "done";
export const STEPS: Step[] = ["plan", "prep", "print", "ship", "done"];

/** Step and the i18n key for the detail beside it. */
export function customerStep(stage: Stage): { step: Step; detail: string } {
  switch (stage) {
    case "requested":
    case "offered":
      return { step: "plan", detail: "step.received" };
    case "scheduled":
      return { step: "plan", detail: "step.scheduled" };
    case "blanks":
      return { step: "prep", detail: "step.blanks" };
    case "printing":
      return { step: "print", detail: "step.onPress" };
    case "qc":
      return { step: "ship", detail: "step.qc" };
    case "packed":
      return { step: "ship", detail: "step.packing" };
    case "shipped":
      return { step: "ship", detail: "step.shipped" };
    case "delivered":
      return { step: "done", detail: "step.delivered" };
    case "cancelled":
      return { step: "plan", detail: "step.cancelled" };
  }
}

/** MOS production status → stage. Unknown statuses read as blanks (prep), as the portal does. */
const MOS_STATUS: Record<string, Stage> = {
  "DATA ENTRY": "scheduled",
  SCHEDULING: "scheduled",
  "NECESITA LABEL": "blanks",
  "PROCESO DE NECK LABEL": "blanks",
  "PROCESO DE LABEL": "blanks",
  "LABEL LISTO": "blanks",
  "EN PRODUCCION": "printing",
  "NECESITA OTRA LOCACION": "printing",
  "NECESITA EMPACAR": "packed",
  "EN PROCESO DE EMPAQUE": "packed",
  "NECESITA QC": "qc",
  "CORRECIÓN DE QC": "qc",
  "RECHAZADO POR QC": "qc",
  "LISTO PARA FULFILLMENT": "packed",
  "LISTO PARA ENVIO": "packed",
};

export function stageFromMos(status: string | undefined): Stage {
  if (!status) return "blanks";
  return MOS_STATUS[status.trim().toUpperCase()] ?? "blanks";
}

export const MOS_STATUSES = Object.keys(MOS_STATUS);

/** What the partner can move the job to next, or undefined when it's not theirs to move. */
export function partnerNext(job: Job): { to: Stage; label: string } | undefined {
  if (job.route.kind !== "partner" || job.route.offer !== "accepted") return undefined;
  const f: Fulfillment = job.route.fulfillment;
  switch (job.stage) {
    case "scheduled":
      return { to: "blanks", label: "partner.next.blanks" };
    case "blanks":
      return { to: "printing", label: "partner.next.printing" };
    case "printing":
      return { to: "packed", label: "partner.next.packed" };
    case "packed":
      return f === "blind_drop"
        ? { to: "shipped", label: "partner.next.shipCustomer" }
        : { to: "qc", label: "partner.next.shipProsper" };
    default:
      return undefined;
  }
}

/** What Prosper staff can move it to next (QC loop, delivery). */
export function staffNext(job: Job): { to: Stage; label: string } | undefined {
  if (job.route.kind === "unrouted" || job.stage === "cancelled") return undefined;
  if (job.route.kind === "inhouse") {
    // Up to packed, MOS's production status moves it (setMosStatus).
    if (job.stage === "packed") return { to: "shipped", label: "Ship to customer" };
    if (job.stage === "shipped") return { to: "delivered", label: "Mark delivered" };
    return undefined;
  }
  if (job.stage === "qc") return { to: "packed", label: "Passed Prosper QC" };
  if (job.stage === "packed" && job.route.fulfillment === "via_prosper_qc")
    return { to: "shipped", label: "Ship to customer" };
  if (job.stage === "shipped") return { to: "delivered", label: "Mark delivered" };
  return undefined;
}

export const STAGE_ORDER: Stage[] = [
  "requested",
  "offered",
  "scheduled",
  "blanks",
  "printing",
  "qc",
  "packed",
  "shipped",
  "delivered",
];

export function isOpen(stage: Stage) {
  return stage !== "delivered" && stage !== "cancelled";
}
