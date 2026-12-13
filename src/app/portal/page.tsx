'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { SectionHeader, StepChevrons, Tile, money, useT } from '@/components/network/brand';
import { formatDay } from '@/lib/network/dates';
import { PORTAL_CUSTOMER_ID } from '@/lib/network/seed';
import { isOpen } from '@/lib/network/stages';
import { useNetwork } from '@/lib/network/store';

export default function PortalOverviewPage() {
  const { jobs } = useNetwork();
  const { t, locale } = useT();
  const mine = jobs
    .filter((j) => j.customerId === PORTAL_CUSTOMER_ID)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = mine.filter((j) => isOpen(j.stage));
  const pieces = open.reduce((s, j) => s + j.qty, 0);
  const value = open.reduce((s, j) => s + j.qty * j.pricePerPiece, 0);
  const next = open
    .filter((j) => j.stage !== 'requested' && j.stage !== 'offered')
    .map((j) => j.dueDate)
    .sort()[0];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow={t('portal.overview.eyebrow')}
        title={t('portal.overview.title')}
        description={t('portal.overview.desc')}
        actions={
          <Link href="/portal/orders/new" className="pb-btn pb-btn-primary">
            <Plus className="size-4" />
            {t('portal.nav.new')}
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile primary label={t('portal.tile.open')} value={open.length} />
        <Tile label={t('portal.tile.pieces')} value={pieces.toLocaleString()} />
        <Tile label={t('portal.tile.next')} value={next ? formatDay(next, locale) : t('portal.tile.none')} />
        <Tile label={t('portal.tile.value')} value={money(value)} />
      </div>

      {/* Phone: one card per order. */}
      <ul className="space-y-2 md:hidden">
        {mine.map((j) => (
          <li key={j.id}>
            <Link href={`/portal/orders/${j.id}`} className="pb-card block p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[13px] font-semibold text-royal">{j.number}</span>
                <span className="text-[13px] tabular-nums text-muted-ink">
                  {t('portal.col.due')} {formatDay(j.dueDate, locale)}
                </span>
              </div>
              <p className="mt-0.5 font-semibold text-navy">{j.title}</p>
              <p className="text-[13px] text-muted-ink">
                {j.qty.toLocaleString()} · {t(`method.${j.method}`)} · {money(j.qty * j.pricePerPiece)}
              </p>
              <div className="mt-2">
                <StepChevrons stage={j.stage} compact />
              </div>
            </Link>
          </li>
        ))}
        {!mine.length && <li className="pb-card p-6 text-center text-muted-ink">{t('portal.empty')}</li>}
      </ul>

      <div className="pb-card hidden overflow-x-auto md:block">
        <table className="pb-table">
          <thead>
            <tr>
              <th>{t('portal.col.order')}</th>
              <th>{t('portal.col.item')}</th>
              <th className="pb-num">{t('portal.col.qty')}</th>
              <th>{t('portal.col.step')}</th>
              <th>{t('portal.col.due')}</th>
              <th className="pb-num">{t('portal.col.total')}</th>
            </tr>
          </thead>
          <tbody>
            {mine.map((j) => (
              <tr key={j.id}>
                <td>
                  <Link href={`/portal/orders/${j.id}`} className="font-semibold text-royal hover:underline">
                    {j.number}
                  </Link>
                </td>
                <td>
                  <p className="font-semibold text-navy">{j.title}</p>
                  <p className="text-[13px] text-muted-ink">
                    {t(`method.${j.method}`)} · {j.garment}
                  </p>
                </td>
                <td className="pb-num">{j.qty.toLocaleString()}</td>
                <td>
                  <StepChevrons stage={j.stage} compact />
                </td>
                <td className="whitespace-nowrap tabular-nums">{formatDay(j.dueDate, locale)}</td>
                <td className="pb-num font-semibold text-navy">{money(j.qty * j.pricePerPiece)}</td>
              </tr>
            ))}
            {!mine.length && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-muted-ink">
                  {t('portal.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
