# Prosper Network — hybrid in-house + partner fulfillment

**Goal:** sell more than the Tijuana plant can print, without the customer ever
dealing with anyone but Prosper. One customer portal in front; behind it, every
job is made either in our plant (tracked in MOS) or at a vetted partner print
shop, picked job by job.

```
            Customer portal (/portal)          ← Prosper brand, EN/ES
                     │  order
                     ▼
            Routing desk (/network)            ← Command, staff
            engine recommends · staff decides
              │                        │
     in-house │                        │ offer
              ▼                        ▼
        MOS (Tijuana A1)       Partner workspace (/partner)
        status feed →          accept · update · ship · payout
              │                        │
              └──── one stage model ───┘
                     │
                     ▼
          Customer sees Plan › Prep › Print › Ship › Done
          (never who made it)
```

## Principles

1. **One brand to the customer.** Partner names never reach the customer. Each
   timeline event carries two texts: the staff text (which can name the
   partner) and an optional customer text (an i18n key, cust.*), and the portal
   renders only the second. Blind-drop partners ship on Prosper labels and
   packing slips.
2. **In-house first.** A full press is cheaper than a partner's margin. The
   plant gets a +6 routing bonus while it can still make the date. Outsourcing
   is for overflow, methods we don't run (embroidery today), and dates the
   plant can't hit.
3. **Explainable routing.** The engine is a pure function. Every candidate
   shows its blockers, cost, margin, landing date, slack and reasons. Staff
   confirm or override. Nothing is routed automatically in phase 1.
4. **Trust is earned by tier.** Preferred partners with ≥ 97% QC pass ship
   blind to the customer. Everyone else ships to Prosper for QC first
   (+3 days, +$0.18/pc). Probation partners take −5 in routing. Paused
   partners get no offers.
5. **Same vocabulary as the portal and MOS.** The customer sees the portal's
   Plan › Prep › Print › Ship › Done steps. In-house jobs take their stage
   from MOS's production statuses, using the mapping from the customer
   portal's DESIGN.md (rule 10).
6. **Same brand as the customer portal.** The portal and partner workspace use
   prosper-customer-portal's tokens: navy #0B1F3A, royal #1E5BFF, warm paper
   #F4F2EE, #E4E2DD hairlines, Blinker type and squared radii, all scoped to
   `.prosper-brand`. Staff screens stay in Command's look.

## Routing policy (src/lib/network/routing.ts)

| Step | Rule |
|---|---|
| Blockers | method not run · colors over the shop's max · under their minimum · lands after the in-hand date · paused · already declined this job |
| Lead time | `base lead + (queued pieces + job) / daily capacity`, in working days, then transit (plant 3d, MX 4d, US 3–4d, +3d via Prosper QC) |
| Cost | blanks + print/pc (screen: +$0.16 per extra color) + setup + freight (+ QC handling) |
| Score | margin 40 (full at 30%) · on-time 25 · slack 20 (full at 7d) · QC 15 · in-house +6 · probation −5 |
| Pick | best eligible score. Ties go to the higher margin. |

Plant inputs come from MOS: the SCHEDULING board had **59 orders, 135,450
pieces** on 2026-12-13, which is about 7.5 working days at an *assumed*
18,000 pcs/day. MOS recorded no production captures in the 72 hours before
that read, so throughput is a setting until phase 2 feeds it.

## Phases

### Phase 1 — working model (this PR) ✅
Built in prospercrm on demo data. A shared browser store syncs across tabs,
so one person can play customer, staff and partner at once.
- `/portal`: order list with steps, new order with live rate-card estimate, order page with customer-only timeline and tracking. EN/ES.
- `/network`: routing desk (needs routing with recommendation, offers and WIP, payouts owed), job routing comparison, partner directory with scorecards.
- `/partner`: shop picker, offers (accept/decline with payout and ship-ready date), next-step buttons, tracking on ship, payout history. EN/ES.
- Domain code in `src/lib/network/` (types, pricing, routing, stages, i18n, seed, store); the screens go through the store's actions only.

### Phase 2 — real data (next)
1. **Database.** Replace `store.ts` with server actions over Postgres (the
   customer portal already runs Neon + Drizzle): `network_job`,
   `network_job_event`, `partner`, `partner_rate`, `partner_user`,
   `partner_payout`. The action signatures stay the same.
2. **MOS in.** Read plant throughput from MOS production captures
   (`produccion_por_maquina`) and the queue from `resumen_tableros`. Follow
   in-house jobs through MOS's tracking/status, the way the customer portal's
   order record does.
3. **MOS out.** When a job is routed in-house, create the order in MOS (or
   queue it for DATA ENTRY) and store the MOS order id on the job.
4. **Auth.** Partner users sign in to their own shop only. Customers come in
   through the customer portal's existing accounts.
5. **Notifications.** Email (Resend, as the portal uses) on offer, accept,
   decline, ship and late risk.

### Phase 3 — inside the customer portal
Move `/portal` into prosper-customer-portal as a "Network orders" module, so
customers have one login. That repo's AGENTS.md says customer-facing routes
and auth changes need Luke's sign-off, and MOS/Printavo integrations belong
to Grok's tree, so this phase needs that decision first.

### Phase 4 — partner ops
Partner onboarding and vetting (sample run, QC audit, insurance, WRAP), rate
cards per partner and method, offer expiry with auto-reroute to the
next-best partner, scorecards computed from real jobs, payouts batched to
finance, art proofs and file hand-off to the partner.

## Business decisions for Luke

- **Blind drop vs QC loop.** The default is QC loop unless preferred and
  ≥ 97% QC. Is that the right bar?
- **Margin floor.** Should the desk refuse a partner below some margin (e.g.
  12%), or just warn?
- **Partner visibility.** Partners see the customer's brand name (it's on the
  art) but no contacts or pricing. Add a non-solicit clause to the partner
  agreement.
- **Pricing to the customer.** Same price wherever it's made (the current
  model), or a rush tier priced off partner capacity?
- **Plant throughput.** Confirm the real pcs/day per method so the queue math
  is right.

## Run it

```bash
npm run dev
```

Open `/network` (staff), `/portal` (customer) and `/partner` (shops) in three
tabs. **Reset demo** on the desk restores the seed data.
