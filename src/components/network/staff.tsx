'use client';

// Staff-side helpers for the routing desk (Command chrome, not the Prosper
// customer brand).

import { StatusBadge, type Tone } from '@/components/status-badge';
import type { Job, Partner, Stage } from '@/lib/network/types';

export const STAGE_LABEL: Record<Stage, string> = {
  requested: 'Needs routing',
  offered: 'Offer out',
  scheduled: 'Scheduled',
  blanks: 'Blanks',
  printing: 'Printing',
  qc: 'Prosper QC',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const STAGE_TONE: Record<Stage, Tone> = {
  requested: 'warn',
  offered: 'info',
  scheduled: 'neutral',
  blanks: 'neutral',
  printing: 'info',
  qc: 'warn',
  packed: 'info',
  shipped: 'info',
  delivered: 'good',
  cancelled: 'neutral',
};

export function StageBadge({ stage }: { stage: Stage }) {
  return <StatusBadge tone={STAGE_TONE[stage]}>{STAGE_LABEL[stage]}</StatusBadge>;
}

export function RouteBadge({ job, partners }: { job: Job; partners: Partner[] }) {
  const r = job.route;
  if (r.kind === 'unrouted') return <StatusBadge tone="neutral">Unrouted</StatusBadge>;
  if (r.kind === 'inhouse')
    return <StatusBadge tone="brand">In-house{r.mosOrder ? ` · MOS ${r.mosOrder}` : ' · MOS entry'}</StatusBadge>;
  const p = partners.find((x) => x.id === r.partnerId);
  return (
    <StatusBadge tone={r.offer === 'accepted' ? 'good' : 'info'}>
      {p?.name ?? r.partnerId}
      {r.offer === 'offered' ? ' · offered' : ''}
    </StatusBadge>
  );
}

export const TIER_TONE: Record<Partner['tier'], Tone> = {
  preferred: 'brand',
  approved: 'good',
  probation: 'warn',
  paused: 'bad',
};

export function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}
