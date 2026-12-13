'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Info, PackageCheck } from 'lucide-react';
import { Pill, SectionHeader, StepChevrons, Tile, money, useT } from '@/components/network/brand';
import { addDays, formatDay } from '@/lib/network/dates';
import { partnerNext } from '@/lib/network/stages';
import { advance, partnerRespond, useNetwork } from '@/lib/network/store';
import { translate } from '@/lib/network/i18n';
import type { Job } from '@/lib/network/types';

type PartnerRoute = Extract<Job['route'], { kind: 'partner' }>;

function payoutOf(j: Job) {
  const r = j.route as PartnerRoute;
  return r.payoutPerPiece * j.qty + r.setupFee;
}

/** Ship-ready date we ask of the partner: in-hand date less transit (and the QC loop). */
function readyBy(j: Job) {
  const r = j.route as PartnerRoute;
  return addDays(j.dueDate, r.fulfillment === 'blind_drop' ? -4 : -7);
}

export function PartnerWorkspace({ partnerId }: { partnerId: string }) {
  const { jobs, partners } = useNetwork();
  const { t } = useT();
  const partner = partners.find((p) => p.id === partnerId);
  if (!partner) {
    return (
      <div className="pb-card p-8 text-center">
        <Link href="/partner" className="pb-btn pb-btn-secondary">{t('partner.pick.title')}</Link>
      </div>
    );
  }
  const mine = jobs.filter((j) => j.route.kind === 'partner' && j.route.partnerId === partner.id);
  const offers = mine.filter((j) => (j.route as PartnerRoute).offer === 'offered');
  const accepted = mine.filter((j) => (j.route as PartnerRoute).offer === 'accepted');
  const active = accepted.filter((j) => ['scheduled', 'blanks', 'printing', 'packed'].includes(j.stage));
  const handedOff = accepted.filter((j) => ['qc', 'shipped', 'delivered'].includes(j.stage));
  const owed = handedOff.filter((j) => !(j.route as PartnerRoute).paid).reduce((s, j) => s + payoutOf(j), 0);

  return (
    <div className="space-y-6">
      <SectionHeader eyebrow={t('partner.eyebrow')} title={partner.name} description={`${partner.city} · ${t('partner.terms', { days: partner.payoutTermsDays })}`} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile primary label={t('partner.tile.offers')} value={offers.length} />
        <Tile label={t('partner.tile.active')} value={active.length} />
        <Tile label={t('partner.tile.pieces')} value={active.reduce((s, j) => s + j.qty, 0).toLocaleString()} />
        <Tile label={t('partner.tile.owed')} value={money(owed)} />
      </div>

      <p className="flex items-start gap-2 rounded border border-line bg-surface px-4 py-3 text-[13px] text-muted-ink">
        <Info className="mt-0.5 size-4 shrink-0 text-royal" />
        {t('partner.rules')}
      </p>

      <section className="space-y-3">
        <div>
          <h2 className="text-[18px] font-bold text-navy">{t('partner.offers')}</h2>
          <p className="text-[14px] text-muted-ink">{t('partner.offers.desc')}</p>
        </div>
        {offers.map((j) => (
          <JobCard key={j.id} job={j}>
            <div className="flex gap-2">
              <button className="pb-btn pb-btn-primary" onClick={() => partnerRespond(j.id, true)}>{t('partner.accept')}</button>
              <button className="pb-btn pb-btn-secondary" onClick={() => partnerRespond(j.id, false)}>{t('partner.decline')}</button>
            </div>
          </JobCard>
        ))}
        {!offers.length && <Empty text={t('partner.offers.none')} />}
      </section>

      <section className="space-y-3">
        <h2 className="text-[18px] font-bold text-navy">{t('partner.active')}</h2>
        {active.map((j) => (
          <JobCard key={j.id} job={j} showStep>
            <NextStep job={j} />
          </JobCard>
        ))}
        {!active.length && <Empty text={t('partner.active.none')} />}
      </section>

      {handedOff.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[18px] font-bold text-navy">{t('partner.history')}</h2>
          <div className="pb-card overflow-x-auto">
            <table className="pb-table min-w-[640px]">
              <tbody>
                {handedOff.map((j) => (
                  <tr key={j.id}>
                    <td className="font-semibold text-navy">{j.number}</td>
                    <td>{j.title}</td>
                    <td className="pb-num">{j.qty.toLocaleString()}</td>
                    <td><StepChevrons stage={j.stage} compact /></td>
                    <td className="pb-num font-semibold text-navy">{money(payoutOf(j))}</td>
                    <td>
                      {(j.route as PartnerRoute).paid ? <Pill tone="good">{t('partner.paid')}</Pill> : <Pill tone="warn">{t('partner.unpaid')}</Pill>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function JobCard({ job, showStep, children }: { job: Job; showStep?: boolean; children: React.ReactNode }) {
  const { t, locale } = useT();
  const r = job.route as PartnerRoute;
  return (
    <article className="pb-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="pb-eyebrow">{job.number} · {job.customerName}</p>
          <h3 className="mt-0.5 text-[18px] font-bold text-navy">{job.title}</h3>
          <p className="mt-0.5 text-[14px] text-muted-ink">
            {t(`method.${job.method}`)}
            {job.method === 'screen' ? ` · ${job.colors}c` : ''} · {job.garment} · {job.qty.toLocaleString()} pcs
          </p>
        </div>
        <div className="text-right">
          <p className="pb-eyebrow">{t('partner.payout')}</p>
          <p className="pb-figure text-[22px]">{money(payoutOf(job))}</p>
          <p className="text-[13px] tabular-nums text-muted-ink">
            {money(r.payoutPerPiece, true)}/pc{r.setupFee ? ` + ${money(r.setupFee)} setup` : ''}
          </p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
        <div>
          <p className="pb-eyebrow">{t('partner.readyBy')}</p>
          <p className="font-semibold tabular-nums text-navy">{formatDay(readyBy(job), locale)}</p>
        </div>
        <div>
          <p className="pb-eyebrow">{t('partner.inHand')}</p>
          <p className="font-semibold tabular-nums text-navy">{formatDay(job.dueDate, locale)}</p>
        </div>
        <div className="flex items-start gap-1.5 text-[13px] text-navy">
          <PackageCheck className="mt-0.5 size-4 shrink-0 text-royal" />
          <span>
            {t(`partner.fulfillment.${r.fulfillment}`)}
            {r.fulfillment === 'blind_drop' && <span className="block text-muted-ink">{job.shipTo}</span>}
          </span>
        </div>
      </div>
      {showStep && (
        <div className="mt-4">
          <StepChevrons stage={job.stage} compact />
        </div>
      )}
      <div className="mt-4">{children}</div>
    </article>
  );
}

function NextStep({ job }: { job: Job }) {
  const { t } = useT();
  const [tracking, setTracking] = useState('');
  const next = partnerNext(job);
  if (!next) return <p className="text-[13px] text-muted-ink">{t('partner.waiting')}</p>;
  const ships = next.to === 'shipped' || next.to === 'qc';
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (ships && !tracking.trim()) return;
        advance(job.id, next.to, 'partner', {
          tracking: ships ? tracking.trim() : undefined,
          text: `${translate('en', next.label)}${ships ? ` · ${tracking.trim()}` : ''}`,
        });
        setTracking('');
      }}
    >
      {ships && (
        <input className="pb-input w-64" placeholder={t('partner.tracking')} value={tracking} onChange={(e) => setTracking(e.target.value)} />
      )}
      <button type="submit" className="pb-btn pb-btn-navy" disabled={ships && !tracking.trim()}>
        {t(next.label)}
      </button>
    </form>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="pb-card px-5 py-6 text-center text-[14px] text-muted-ink">{text}</p>;
}
