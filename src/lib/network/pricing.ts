// What the customer pays (Prosper's rate card) and what a job costs to make
// in the plant or at a partner. Pure. The rate card here is the demo card —
// the live one is the customer portal's rate card (lib/pricing there).

import type { Method } from "./types";

export const METHODS: Method[] = ["screen", "dtg", "embroidery", "sublimation", "dtf"];

export const GARMENTS: { id: string; label: string; blank: number }[] = [
  { id: "bc3001", label: "Tee — Bella+Canvas 3001", blank: 3.1 },
  { id: "g5000", label: "Tee — Gildan 5000", blank: 2.25 },
  { id: "ss4500", label: "Hoodie — Independent SS4500", blank: 11.5 },
  { id: "g18000", label: "Crewneck — Gildan 18000", blank: 7.4 },
  { id: "polo", label: "Polo — Port Authority K500", blank: 9.8 },
  { id: "cap", label: "Cap — Richardson 112", blank: 4.6 },
];

export function garmentByLabel(label: string) {
  return GARMENTS.find((g) => g.label === label);
}

/** Customer print price per piece, before quantity breaks. */
const PRINT_LIST: Record<Method, (colors: number) => number> = {
  screen: (c) => 1.1 + 0.35 * Math.max(1, c),
  dtg: () => 3.4,
  embroidery: () => 4.2,
  sublimation: () => 3.1,
  dtf: () => 2.6,
};

export function qtyBreak(qty: number): number {
  if (qty < 500) return 1.6;
  if (qty < 2500) return 1.25;
  if (qty < 10000) return 1;
  return 0.88;
}

export const SCREEN_SETUP_PER_COLOR = 25;
export const SETUP_WAIVED_AT = 2500;

export type Estimate = {
  printPerPiece: number;
  blankPerPiece: number;
  pricePerPiece: number;
  setup: number;
  total: number;
};

export function estimate(input: {
  method: Method;
  colors: number;
  qty: number;
  garment: string;
}): Estimate {
  const blankPerPiece = garmentByLabel(input.garment)?.blank ?? 3;
  const printPerPiece = round2(PRINT_LIST[input.method](input.colors) * qtyBreak(input.qty));
  const pricePerPiece = round2(printPerPiece + blankPerPiece);
  const setup =
    input.method === "screen" && input.qty < SETUP_WAIVED_AT
      ? SCREEN_SETUP_PER_COLOR * Math.max(1, input.colors)
      : 0;
  return {
    printPerPiece,
    blankPerPiece,
    pricePerPiece,
    setup,
    total: round2(pricePerPiece * input.qty + setup),
  };
}

/** Print cost per piece from a base rate. Screen adds per extra color. */
export function printCost(base: number, method: Method, colors: number): number {
  return method === "screen" ? round2(base + 0.16 * (Math.max(1, colors) - 1)) : base;
}

/** Handling when a partner job comes back through Prosper for QC and pack-out. */
export const QC_HANDLING_PER_PIECE = 0.18;

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}
