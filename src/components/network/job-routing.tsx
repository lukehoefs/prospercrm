'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, Star } from 'lucide-react';
import { StatusBadge } from '@/components/status-badge';
import { RouteBadge, StageBadge, pct } from '@/components/network/staff';
import { formatDay, formatWhen, todayIso } from '@/lib/network/dates';
import { translate } from '@/lib/network/i18n';
import { routeJob, type Candidate } from '@/lib/network/routing';
import { PLANT } from '@/lib/network/seed';
import { MOS_STATUSES, staffNext } from '@/lib/network/stages';
import { advance, offerToPartner, routeInhouse, setMosStatus, useNetwork, withdrawOffer } from '@/lib/network/store';
import { formatUsd, formatUsdExact } from '@/lib/utils';
import { cn } from '@/lib/utils';

const ACTOR_LABEL = { customer: 'Customer', prosper: 'Prosper', partner: 'Partner', mos: 'MOS' } as const;

export function JobRouting({ id }: { id: string }) {
  const { jobs, partners } = useNetwork();
  const job = jobs.find((j) => j.id === id);
  const [mosOrder, setMosOrder] = useState('');
  if (!job) {
    return (
      <div className="panel p-6 text-center text-[13px] text-slate-500">
        Job not found. <Link href="/network" className="font-medium text-navy underline">Back to the desk</Link>
      </div>
    );
  }
  const routable = job.stage === 'requested';
  const result = routeJob(job, PLANT, partners, todayIso());
  const next = staffNext(job);
  const revenue = job.pricePerPiece * job.qty;

  function assign(c: Candidate) {
    if (!job) return;
    if (c.kind === 'inhouse') routeInhouse(job.id);
    else {
      const p = partners.find((x) => x.id === c.id);
      if (p) offerToPartner(job.id, c, p);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Link href="/network" className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-500 hover:text-navy">
        <ArrowLeft className="size-3.5" /> Routing desk
      </Link>

      <div className="panel">
        <div className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div>
            <p className="eyebrow">{job.number} · {job.customerName}</p>
            <h1 className="text-[1.25rem] font-semibold tracking-tight text-navy">{job.title}</h1>
            <p className="mt-0.5 text-[13px] text-slate-500">
              {job.method}{job.method === 'screen' ? ` · ${job.colors} colors` : ''} · {job.garment} · {job.qty.toLocaleString()} pcs · in hand {formatDay(job.dueDate)} · {job.shipTo}
            </p>
            {job.notes && <p className="mt-1 text-[13px] text-slate-700">“{job.notes}”</p>}
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex gap-1.5">
              <RouteBadge job={job} partners={partners} />
              <StageBadge stage={job.stage} />
            </div>
            <p className="font-mono text-[12px] tabular-nums text-slate-500">
              Customer price {formatUsdExact(job.pricePerPiece)}/pc · {formatUsd(revenue)}
            </p>
            <Link href={`/portal/orders/${job.id}`} target="_blank" className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-navy">
              <Eye className="size-3" /> What the customer sees
            </Link>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="section-title">Who should make it</h2>
          <span className="text-[11px] text-slate-500">
            Score = margin 40 · on-time 25 · slack 20 · QC 15 · in-house +6 · probation −5
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table text-[13px]">
            <thead>
              <tr>
                <th className="text-left">Option</th>
                <th className="text-right">Score</th>
                <th className="text-right">Print/pc</th>
                <th className="text-right">Cost</th>
                <th className="text-right">Margin</th>
                <th className="text-left">Ready → lands</th>
                <th className="text-left">Why</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {result.candidates.map((c) => {
                const isRec = c.id === result.recommended?.id;
                return (
                  <tr key={c.id} className={cn(!c.eligible && 'opacity-55', isRec && 'bg-cyan/[0.06]')}>
                    <td>
                      <p className="flex items-center gap-1.5 font-semibold text-navy">
                        {isRec && <Star className="size-3.5 fill-cyan text-cyan" />}
                        {c.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {c.kind === 'inhouse' ? 'In-house' : c.fulfillment === 'blind_drop' ? 'Partner · blind drop' : 'Partner · via Prosper QC'}
                      </p>
                    </td>
                    <td className="text-right font-mono font-semibold tabular-nums">{c.eligible ? c.score : '—'}</td>
                    <td className="text-right font-mono tabular-nums">{c.capable ? formatUsdExact(c.printPerPiece) : '—'}</td>
                    <td className="text-right font-mono tabular-nums">{c.capable ? formatUsd(c.cost) : '—'}</td>
                    <td className="text-right font-mono tabular-nums">
                      {c.capable ? (
                        <>
                          <span className="font-semibold text-navy">{formatUsd(c.margin)}</span>
                          <span className="block text-[11px] text-slate-500">{pct(c.marginPct)}</span>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="font-mono text-[12px]">
                      {c.capable ? (
                        <>
                          {formatDay(c.readyDate)} → {formatDay(c.arrivalDate)}
                          <span className={cn('block text-[11px]', c.slackDays < 0 ? 'text-red-700' : c.slackDays < 3 ? 'text-amber-700' : 'text-slate-500')}>
                            {c.slackDays >= 0 ? `+${c.slackDays}d slack` : `${c.slackDays}d late`}
                          </span>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="max-w-[280px] text-[12px]">
                      {c.blockers.map((b) => (
                        <p key={b} className="text-red-700">✕ {b}</p>
                      ))}
                      {c.eligible && c.reasons.map((r) => (
                        <p key={r} className="text-slate-600">{r}</p>
                      ))}
                    </td>
                    <td className="text-right">
                      {routable && c.eligible && (
                        <button
                          onClick={() => assign(c)}
                          className={cn(
                            'inline-flex h-7 items-center whitespace-nowrap rounded px-2.5 text-[12px] font-semibold',
                            isRec ? 'bg-cyan text-navy hover:bg-cyan/90' : 'border border-border bg-card hover:bg-muted',
                          )}
                        >
                          {c.kind === 'inhouse' ? 'Make in-house' : 'Offer job'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!routable && (
          <p className="border-t border-border px-3 py-2 text-[12px] text-slate-500">
            Routed. The comparison is live for reference — today&apos;s queues, not the ones at routing time.
          </p>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="panel">
          <div className="panel-header">
            <h2 className="section-title">Next step</h2>
          </div>
          <div className="space-y-3 p-3 text-[13px]">
            {routable && <p className="text-slate-600">Pick who makes it above. Partners get an offer they accept or decline; in-house goes to MOS order entry.</p>}
            {job.route.kind === 'partner' && job.route.offer === 'offered' && (
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-slate-600">Waiting on the partner to accept.</p>
                <Link href={`/partner/${job.route.partnerId}`} target="_blank" className="font-medium text-navy underline">Open their workspace ↗</Link>
                <button onClick={() => withdrawOffer(job.id)} className="ml-auto inline-flex h-7 items-center rounded border border-border bg-card px-2.5 text-[12px] font-medium hover:bg-muted">
                  Withdraw offer
                </button>
              </div>
            )}
            {job.route.kind === 'inhouse' && (job.stage === 'scheduled' || job.stage === 'blanks' || job.stage === 'printing' || job.stage === 'qc') && (
              <div className="space-y-2">
                {!job.route.mosOrder && (
                  <form
                    className="flex items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (mosOrder.trim()) setMosStatus(job.id, 'SCHEDULING', mosOrder.trim());
                    }}
                  >
                    <input value={mosOrder} onChange={(e) => setMosOrder(e.target.value)} placeholder="MOS order #" className="h-7 w-32 rounded border border-border px-2 font-mono text-[12px]" />
                    <button className="inline-flex h-7 items-center rounded bg-cyan px-2.5 text-[12px] font-semibold text-navy">Link MOS order</button>
                  </form>
                )}
                <p className="text-slate-600">
                  MOS status <span className="font-mono font-medium text-navy">{job.route.mosStatus ?? '—'}</span>. In production this follows MOS&apos;s feed; here you can play MOS:
                </p>
                <select
                  className="h-7 rounded border border-border bg-card px-2 font-mono text-[12px]"
                  value=""
                  onChange={(e) => e.target.value && setMosStatus(job.id, e.target.value)}
                >
                  <option value="">Set MOS status…</option>
                  {MOS_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}
            {next && (
              <button onClick={() => advance(job.id, next.to, 'prosper', { text: next.label })} className="inline-flex h-8 items-center gap-1.5 rounded bg-cyan px-3 text-[12px] font-semibold text-navy hover:bg-cyan/90">
                <CheckCircle2 className="size-3.5" /> {next.label}
              </button>
            )}
            {job.tracking && <p className="font-mono text-[12px] text-slate-600">Tracking {job.tracking}</p>}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="section-title">Timeline</h2>
            <span className="text-[11px] text-slate-500"><StatusBadge tone="brand">C</StatusBadge> = the customer saw it</span>
          </div>
          <ul className="divide-y divide-border">
            {job.events.slice().reverse().map((e, i) => (
              <li key={i} className="flex items-start gap-2 px-3 py-2">
                <span className="w-14 shrink-0 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">{ACTOR_LABEL[e.by]}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-navy">{e.text}</p>
                  {e.customerText && <p className="text-[11px] text-slate-500">Customer read: “{translate('en', e.customerText)}”</p>}
                </div>
                {e.customerText && <StatusBadge tone="brand">C</StatusBadge>}
                <time className="shrink-0 font-mono text-[11px] text-slate-500">{formatWhen(e.at)}</time>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
