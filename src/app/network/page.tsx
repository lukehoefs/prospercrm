'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { RouteBadge, StageBadge, pct } from '@/components/network/staff';
import { formatDay, todayIso } from '@/lib/network/dates';
import { routeJob } from '@/lib/network/routing';
import { PLANT } from '@/lib/network/seed';
import { isOpen, staffNext } from '@/lib/network/stages';
import { advance, markPaid, resetDemo, useNetwork } from '@/lib/network/store';
import { formatCompact, formatUsd } from '@/lib/utils';

export default function RoutingDeskPage() {
  const { jobs, partners } = useNetwork();
  const today = todayIso();
  const toRoute = jobs.filter((j) => j.stage === 'requested');
  const offers = jobs.filter((j) => j.stage === 'offered');
  const inWork = jobs.filter((j) => isOpen(j.stage) && j.stage !== 'requested' && j.stage !== 'offered');
  const inhouse = inWork.filter((j) => j.route.kind === 'inhouse');
  const partnerWip = inWork.filter((j) => j.route.kind === 'partner');
  const owed = jobs.filter(
    (j) => j.route.kind === 'partner' && j.route.offer === 'accepted' && !j.route.paid && ['qc', 'packed', 'shipped', 'delivered'].includes(j.stage),
  );
  const owedTotal = owed.reduce((s, j) => s + (j.route.kind === 'partner' ? j.route.payoutPerPiece * j.qty + j.route.setupFee : 0), 0);
  const partnerPieces = partnerWip.reduce((s, j) => s + j.qty, 0);
  const inhousePieces = inhouse.reduce((s, j) => s + j.qty, 0);
  const queueDays = PLANT.queuedPieces / PLANT.dailyCapacity;

  return (
    <div className="flex flex-col gap-3">
      <PageHeader
        eyebrow="Prosper Network"
        title="Routing desk"
        description="Every customer job, made in Tijuana or at a partner shop. The customer only ever sees Prosper."
        actions={
          <>
            <Link href="/network/partners" className="inline-flex h-8 items-center rounded border border-border bg-card px-2.5 text-[12px] font-medium hover:bg-muted">
              Partners
            </Link>
            <Link href="/portal" target="_blank" className="inline-flex h-8 items-center rounded border border-border bg-card px-2.5 text-[12px] font-medium hover:bg-muted">
              Customer portal ↗
            </Link>
            <Link href="/partner" target="_blank" className="inline-flex h-8 items-center rounded border border-border bg-card px-2.5 text-[12px] font-medium hover:bg-muted">
              Partner workspace ↗
            </Link>
            <button onClick={() => confirm('Reset the demo data?') && resetDemo()} className="inline-flex h-8 items-center rounded px-2.5 text-[12px] font-medium text-slate-500 hover:text-navy">
              Reset demo
            </button>
          </>
        }
      />

      <div className="kpi-strip">
        <div>
          <p className="kpi-label">Needs routing</p>
          <p className="kpi-value">{toRoute.length}</p>
          <p className="kpi-hint">{offers.length} offers out</p>
        </div>
        <div>
          <p className="kpi-label">Plant queue</p>
          <p className="kpi-value">{queueDays.toFixed(1)}d</p>
          <p className="kpi-hint">{formatCompact(PLANT.queuedPieces)} pcs on MOS SCHEDULING</p>
        </div>
        <div>
          <p className="kpi-label">In-house WIP</p>
          <p className="kpi-value">{formatCompact(inhousePieces)}</p>
          <p className="kpi-hint">{inhouse.length} network job{inhouse.length === 1 ? '' : 's'}</p>
        </div>
        <div>
          <p className="kpi-label">Partner WIP</p>
          <p className="kpi-value">{formatCompact(partnerPieces)}</p>
          <p className="kpi-hint">{partnerWip.length} jobs at {new Set(partnerWip.map((j) => j.route.kind === 'partner' && j.route.partnerId)).size} shops</p>
        </div>
        <div>
          <p className="kpi-label">Payouts owed</p>
          <p className="kpi-value">{formatUsd(owedTotal)}</p>
          <p className="kpi-hint">{owed.length} jobs past hand-off</p>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="section-title">Needs routing</h2>
          <span className="text-[11px] text-slate-500">Recommendation = best eligible score · in-house first</span>
        </div>
        <table className="data-table text-[13px]">
          <thead>
            <tr>
              <th className="text-left">Job</th>
              <th className="text-left">Customer</th>
              <th className="text-right">Qty</th>
              <th className="text-left">In hand</th>
              <th className="text-left">Recommended</th>
              <th className="text-right">Margin</th>
              <th className="text-left">Lands</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {toRoute.map((j) => {
              const r = routeJob(j, PLANT, partners, today).recommended;
              return (
                <tr key={j.id}>
                  <td>
                    <p className="font-mono font-medium text-navy">{j.number}</p>
                    <p className="text-[12px] text-slate-500">{j.title} · {j.method}{j.method === 'screen' ? ` ${j.colors}c` : ''}</p>
                  </td>
                  <td className="font-semibold text-navy">{j.customerName}</td>
                  <td className="text-right font-mono tabular-nums">{j.qty.toLocaleString()}</td>
                  <td className="font-mono text-[12px]">{formatDay(j.dueDate)}</td>
                  <td>
                    {r ? (
                      <span className="font-semibold text-navy">{r.name}</span>
                    ) : (
                      <span className="font-semibold text-red-700">No one can make the date</span>
                    )}
                  </td>
                  <td className="text-right font-mono tabular-nums">{r ? pct(r.marginPct) : '—'}</td>
                  <td className="font-mono text-[12px]">{r ? `${formatDay(r.arrivalDate)} · +${r.slackDays}d` : '—'}</td>
                  <td className="text-right">
                    <Link href={`/network/jobs/${j.id}`} className="inline-flex h-7 items-center rounded bg-cyan px-2.5 text-[12px] font-semibold text-navy hover:bg-cyan/90">
                      Route
                    </Link>
                  </td>
                </tr>
              );
            })}
            {!toRoute.length && (
              <tr>
                <td colSpan={8} className="py-5 text-center text-slate-500">Everything is routed.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="section-title">Offers out & in work</h2>
          <span className="text-[11px] text-slate-500">In-house stages follow MOS · partner stages follow the partner</span>
        </div>
        <table className="data-table text-[13px]">
          <thead>
            <tr>
              <th className="text-left">Job</th>
              <th className="text-left">Customer</th>
              <th className="text-left">Made by</th>
              <th className="text-right">Qty</th>
              <th className="text-left">Stage</th>
              <th className="text-left">In hand</th>
              <th className="text-right">Prosper action</th>
            </tr>
          </thead>
          <tbody>
            {[...offers, ...inWork].map((j) => {
              const next = staffNext(j);
              return (
                <tr key={j.id}>
                  <td>
                    <Link href={`/network/jobs/${j.id}`} className="font-mono font-medium text-navy hover:text-cyan">{j.number}</Link>
                    <p className="text-[12px] text-slate-500">{j.title}</p>
                  </td>
                  <td className="font-semibold text-navy">{j.customerName}</td>
                  <td><RouteBadge job={j} partners={partners} /></td>
                  <td className="text-right font-mono tabular-nums">{j.qty.toLocaleString()}</td>
                  <td><StageBadge stage={j.stage} /></td>
                  <td className="font-mono text-[12px]">{formatDay(j.dueDate)}</td>
                  <td className="text-right">
                    {next ? (
                      <button onClick={() => advance(j.id, next.to, 'prosper', { text: next.label })} className="inline-flex h-7 items-center rounded border border-border bg-card px-2.5 text-[12px] font-medium hover:bg-muted">
                        {next.label}
                      </button>
                    ) : (
                      <span className="text-[12px] text-slate-400">{j.route.kind === 'inhouse' ? 'Follows MOS' : 'With partner'}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {owed.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="section-title">Partner payouts</h2>
            <span className="text-[11px] text-slate-500">Due once the partner hands off (shipped or at Prosper QC)</span>
          </div>
          <table className="data-table text-[13px]">
            <tbody>
              {owed.map((j) => {
                const r = j.route.kind === 'partner' ? j.route : undefined;
                const p = partners.find((x) => x.id === r?.partnerId);
                return (
                  <tr key={j.id}>
                    <td className="font-mono font-medium text-navy">{j.number}</td>
                    <td className="font-semibold text-navy">{p?.name}</td>
                    <td className="text-[12px] text-slate-500">net {p?.payoutTermsDays}</td>
                    <td className="text-right font-mono font-semibold tabular-nums text-navy">
                      {r && formatUsd(r.payoutPerPiece * j.qty + r.setupFee)}
                    </td>
                    <td className="text-right">
                      <button onClick={() => markPaid(j.id)} className="inline-flex h-7 items-center rounded border border-border bg-card px-2.5 text-[12px] font-medium hover:bg-muted">
                        Mark paid
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
