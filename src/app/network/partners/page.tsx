'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { TIER_TONE, pct } from '@/components/network/staff';
import { PLANT } from '@/lib/network/seed';
import { useNetwork } from '@/lib/network/store';
import { formatCompact, formatUsdExact } from '@/lib/utils';

export default function PartnersPage() {
  const { partners, jobs } = useNetwork();
  const totalCap = partners.filter((p) => p.tier !== 'paused').reduce((s, p) => s + p.dailyCapacity, 0);
  return (
    <div className="flex flex-col gap-3">
      <PageHeader
        eyebrow="Prosper Network"
        title="Partner shops"
        description="Vetted shops that make Prosper work under Prosper's name. Tier sets how much they get and whether they ship blind."
        actions={
          <Link href="/network" className="inline-flex h-8 items-center rounded border border-border bg-card px-2.5 text-[12px] font-medium hover:bg-muted">
            Routing desk
          </Link>
        }
      />
      <div className="kpi-strip">
        <div>
          <p className="kpi-label">Active partners</p>
          <p className="kpi-value">{partners.filter((p) => p.tier !== 'paused').length}</p>
          <p className="kpi-hint">{partners.length} on file</p>
        </div>
        <div>
          <p className="kpi-label">Partner capacity</p>
          <p className="kpi-value">{formatCompact(totalCap)}/day</p>
          <p className="kpi-hint">vs plant {formatCompact(PLANT.dailyCapacity)}/day</p>
        </div>
        <div>
          <p className="kpi-label">Surge headroom</p>
          <p className="kpi-value">+{Math.round((totalCap / PLANT.dailyCapacity) * 100)}%</p>
          <p className="kpi-hint">on top of Tijuana</p>
        </div>
      </div>

      <div className="panel overflow-x-auto">
        <table className="data-table text-[13px]">
          <thead>
            <tr>
              <th className="text-left">Shop</th>
              <th className="text-left">Tier</th>
              <th className="text-left">Methods</th>
              <th className="text-right">Rates /pc</th>
              <th className="text-left">Load</th>
              <th className="text-right">On time</th>
              <th className="text-right">QC pass</th>
              <th className="text-right">Jobs</th>
              <th className="text-left">Ships</th>
            </tr>
          </thead>
          <tbody>
            {partners.map((p) => {
              const load = Math.min(1, p.queuedPieces / (p.dailyCapacity * 10));
              const open = jobs.filter((j) => j.route.kind === 'partner' && j.route.partnerId === p.id && !['delivered', 'cancelled'].includes(j.stage)).length;
              return (
                <tr key={p.id}>
                  <td>
                    <p className="font-semibold text-navy">{p.name}</p>
                    <p className="text-[12px] text-slate-500">{p.city} · {p.contact}</p>
                  </td>
                  <td><StatusBadge tone={TIER_TONE[p.tier]}>{p.tier}</StatusBadge></td>
                  <td className="text-[12px]">
                    {p.methods.join(', ')}
                    {p.methods.includes('screen') && <span className="text-slate-500"> · ≤{p.maxColors}c</span>}
                    <p className="text-[11px] text-slate-500">min {p.minQty.toLocaleString()} · {p.baseLeadDays}d lead</p>
                  </td>
                  <td className="text-right font-mono text-[12px] tabular-nums">
                    {Object.entries(p.rates).map(([m, r]) => (
                      <p key={m}>{m} {formatUsdExact(r!)}</p>
                    ))}
                  </td>
                  <td className="min-w-[140px]">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className={`h-full ${load > 0.7 ? 'bg-amber-500' : 'bg-cyan'}`} style={{ width: `${Math.max(3, load * 100)}%` }} />
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {formatCompact(p.queuedPieces)} queued · {formatCompact(p.dailyCapacity)}/day · {open} open
                    </p>
                  </td>
                  <td className={`text-right font-mono tabular-nums ${p.onTime < 0.9 ? 'text-amber-700' : ''}`}>{pct(p.onTime)}</td>
                  <td className={`text-right font-mono tabular-nums ${p.qcPass < 0.95 ? 'text-amber-700' : ''}`}>{pct(p.qcPass)}</td>
                  <td className="text-right font-mono tabular-nums">{p.jobsCompleted}</td>
                  <td className="text-[12px]">
                    {p.tier === 'preferred' && p.qcPass >= 0.97 ? 'Blind drop' : 'Via Prosper QC'}
                    <p className="text-[11px] text-slate-500">net {p.payoutTermsDays}</p>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="px-1 text-[11px] text-slate-500">
        Blind drop needs preferred tier and ≥ 97% QC pass. Probation partners take a −5 routing penalty and always ship through Prosper QC. Paused partners get no offers.
      </p>
    </div>
  );
}
