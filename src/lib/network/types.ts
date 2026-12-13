// Prosper Network — the hybrid fulfillment model.
//
// The customer buys from Prosper and only ever sees Prosper. Behind that,
// every job is routed either to Prosper's own plant (tracked in MOS) or to a
// vetted partner print shop. These types are shared by the three surfaces:
// the customer portal (/portal), the staff routing desk (/network) and the
// partner workspace (/partner).

export type Method = "screen" | "dtg" | "embroidery" | "sublimation" | "dtf";

export type PartnerTier = "preferred" | "approved" | "probation" | "paused";

/** How a partner-printed job reaches the customer. */
export type Fulfillment =
  /** Partner ships straight to the customer on Prosper labels and packing slips. */
  | "blind_drop"
  /** Partner ships to Prosper; Prosper QCs, packs and ships. */
  | "via_prosper_qc";

export type Partner = {
  id: string;
  name: string;
  city: string;
  region: "US-West" | "US-Central" | "US-East" | "MX";
  methods: Method[];
  /** Most screen colors they can run. */
  maxColors: number;
  /** Pieces per working day they commit to Prosper. */
  dailyCapacity: number;
  /** Pieces already queued for Prosper (and their own work they disclose). */
  queuedPieces: number;
  minQty: number;
  /** Days from accepted job to ready-to-ship, before any queue. */
  baseLeadDays: number;
  /** Their price to Prosper, per piece print-only, by method. */
  rates: Partial<Record<Method, number>>;
  /** Their setup per screen / per design. */
  setupPerColor: number;
  /** Freight per piece to a US customer from their dock. */
  freightPerPiece: number;
  /** Last 90 days, 0–1. */
  onTime: number;
  /** Last 90 days, 0–1, Prosper QC pass rate. */
  qcPass: number;
  jobsCompleted: number;
  tier: PartnerTier;
  certifications: string[];
  contact: string;
  payoutTermsDays: number;
};

/** Prosper's own plant, as the routing engine sees it. */
export type Plant = {
  name: string;
  methods: Method[];
  maxColors: number;
  /** Pieces per working day, all presses. */
  dailyCapacity: number;
  /** Pieces waiting on MOS's SCHEDULING board. */
  queuedPieces: number;
  queuedOrders: number;
  baseLeadDays: number;
  /** Prosper's internal cost per piece, print-only, by method. */
  costs: Partial<Record<Method, number>>;
  setupPerColor: number;
  freightPerPiece: number;
  onTime: number;
  qcPass: number;
  /** Where the queue numbers came from and when. */
  source: string;
};

/** Internal stage. Each surface translates it into its own words. */
export type Stage =
  | "requested" // customer submitted, Prosper hasn't routed it
  | "offered" // sent to a partner, waiting for accept
  | "scheduled" // accepted (partner) or entered into MOS (in-house)
  | "blanks" // blanks pulled / received
  | "printing"
  | "qc"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type Route =
  | { kind: "unrouted" }
  | { kind: "inhouse"; mosOrder?: string; mosStatus?: string }
  | {
      kind: "partner";
      partnerId: string;
      offer: "offered" | "accepted" | "declined";
      /** Agreed print price per piece, what Prosper pays the partner. */
      payoutPerPiece: number;
      setupFee: number;
      fulfillment: Fulfillment;
      paid: boolean;
    };

export type Actor = "customer" | "prosper" | "partner" | "mos";

export type JobEvent = {
  at: string; // ISO timestamp
  by: Actor;
  /** What staff and partners read. */
  text: string;
  /** i18n key (cust.*) of what the customer reads, when it's for them.
   *  Never names a partner. */
  customerText?: string;
};

export type Job = {
  id: string;
  number: string; // PN-1042
  customerId: string;
  customerName: string;
  title: string;
  garment: string;
  method: Method;
  colors: number;
  qty: number;
  /** YYYY-MM-DD the customer needs it in hand. */
  dueDate: string;
  shipTo: string;
  notes?: string;
  createdAt: string;
  /** Customer price per piece, print + garment, from Prosper's rate card. */
  pricePerPiece: number;
  /** Garment cost per piece, Prosper buys blanks either way. */
  blankCostPerPiece: number;
  stage: Stage;
  route: Route;
  tracking?: string;
  /** Partners that declined it, so the engine skips them. */
  declinedBy: string[];
  events: JobEvent[];
};

export type Customer = {
  id: string;
  name: string;
  contact: string;
  shipTo: string;
};
