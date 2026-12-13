'use client';

import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Truck } from 'lucide-react';
import { StepChevrons, money, useT } from '@/components/network/brand';
import { formatDay, formatWhen } from '@/lib/network/dates';
import { PORTAL_CUSTOMER_ID } from '@/lib/network/seed';
import { useNetwork } from '@/lib/network/store';

export function PortalOrder({ id }: { id: string }) {
  const { jobs } = useNetwork();
  const { t, locale } = useT();
  const job = jobs.find((j) => j.id === id && j.customerId === PORTAL_CUSTOMER_ID);

  if (!job) {
    return (
      <div className="pb-card p-8 text-center">
        <p className="text-muted-ink">{t('order.notFound')}</p>
        <Link href="/portal" className="pb-btn pb-btn-secondary mt-4">{t('order.back')}</Link>
      </div>
    );
  }

  // Only what's written for the customer. Partner names live in `text`, never here.
  const timeline = job.events.filter((e) => e.customerText).slice().reverse();

  return (
    <div className="space-y-5">
      <Link href="/portal" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-muted-ink hover:text-navy">
        <ArrowLeft className="size-4" />
        {t('order.back')}
      </Link>

      <div className="pb-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="pb-eyebrow">{job.number}</p>
            <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-navy">{job.title}</h1>
            <p className="mt-1 text-[14px] text-muted-ink">
              {t(`method.${job.method}`)}
              {job.method === 'screen' ? ` · ${job.colors}c` : ''} · {job.garment}
            </p>
          </div>
          <div className="text-right">
            <p className="pb-eyebrow">{t('portal.col.total')}</p>
            <p className="pb-figure text-[24px]">{money(job.qty * job.pricePerPiece)}</p>
            <p className="text-[13px] tabular-nums text-muted-ink">
              {job.qty.toLocaleString()} × {money(job.pricePerPiece, true)}
            </p>
          </div>
        </div>
        <div className="mt-5">
          <StepChevrons stage={job.stage} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
          <Fact label={t('order.placed')} value={formatDay(job.createdAt, locale)} />
          <Fact label={t('field.due')} value={formatDay(job.dueDate, locale)} />
          <Fact label={t('field.qty')} value={job.qty.toLocaleString()} />
          <Fact label={t('field.shipTo')} value={job.shipTo} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="pb-card p-5">
          <h2 className="pb-eyebrow">{t('order.timeline')}</h2>
          <ol className="mt-3 space-y-3">
            {timeline.map((e, i) => (
              <li key={i} className="flex gap-3">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${i === 0 ? 'bg-royal' : 'bg-line'}`} />
                <div>
                  <p className="text-[14px] font-semibold text-navy">{t(e.customerText!)}</p>
                  <p className="text-[12px] tabular-nums text-muted-ink">{formatWhen(e.at, locale)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <aside className="space-y-5">
          <div className="pb-card p-5">
            <h2 className="pb-eyebrow flex items-center gap-1.5"><Truck className="size-3.5" />{t('order.tracking')}</h2>
            <p className="mt-2 text-[14px] tabular-nums text-navy">{job.tracking ?? <span className="text-muted-ink">{t('order.trackingNone')}</span>}</p>
          </div>
          <div className="pb-card flex items-center gap-2.5 p-4 text-[14px] font-semibold text-navy">
            <ShieldCheck className="size-5 text-royal" />
            {t('order.madeBy')}
          </div>
          {job.notes && (
            <div className="pb-card p-5">
              <h2 className="pb-eyebrow">{t('field.notes')}</h2>
              <p className="mt-2 text-[14px]">{job.notes}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="pb-eyebrow">{label}</p>
      <p className="mt-0.5 truncate text-[14px] font-semibold tabular-nums text-navy">{value}</p>
    </div>
  );
}
