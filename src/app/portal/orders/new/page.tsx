'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SectionHeader, money, useT } from '@/components/network/brand';
import { addDays, todayIso } from '@/lib/network/dates';
import { GARMENTS, METHODS, SETUP_WAIVED_AT, estimate } from '@/lib/network/pricing';
import { CUSTOMERS, PORTAL_CUSTOMER_ID } from '@/lib/network/seed';
import { submitJob } from '@/lib/network/store';
import type { Method } from '@/lib/network/types';

export default function NewOrderPage() {
  const router = useRouter();
  const { t } = useT();
  const customer = CUSTOMERS.find((c) => c.id === PORTAL_CUSTOMER_ID)!;
  const [title, setTitle] = useState('');
  const [garment, setGarment] = useState(GARMENTS[0].label);
  const [method, setMethod] = useState<Method>('screen');
  const [colors, setColors] = useState(2);
  const [qty, setQty] = useState(1000);
  const [dueDate, setDueDate] = useState(() => addDays(todayIso(), 21));
  const [shipTo, setShipTo] = useState(customer.shipTo);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(false);

  const est = useMemo(() => estimate({ method, colors, qty: qty || 0, garment }), [method, colors, qty, garment]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !qty || qty < 1 || !dueDate) {
      setError(true);
      return;
    }
    const id = submitJob({
      customerId: customer.id,
      title: title.trim(),
      garment,
      method,
      colors,
      qty,
      dueDate,
      shipTo,
      notes: notes.trim() || undefined,
    });
    router.push(`/portal/orders/${id}`);
  }

  return (
    <div className="space-y-6">
      <SectionHeader eyebrow={t('portal.new.eyebrow')} title={t('portal.new.title')} description={t('portal.new.desc')} />
      <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="pb-card grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="pb-label" htmlFor="title">{t('field.title')}</label>
            <input id="title" className="pb-input" value={title} placeholder={t('field.titlePlaceholder')} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="pb-label" htmlFor="garment">{t('field.garment')}</label>
            <select id="garment" className="pb-input" value={garment} onChange={(e) => setGarment(e.target.value)}>
              {GARMENTS.map((g) => (
                <option key={g.id} value={g.label}>{g.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="pb-label" htmlFor="method">{t('field.method')}</label>
            <select id="method" className="pb-input" value={method} onChange={(e) => setMethod(e.target.value as Method)}>
              {METHODS.map((m) => (
                <option key={m} value={m}>{t(`method.${m}`)}</option>
              ))}
            </select>
          </div>
          {method === 'screen' && (
            <div>
              <label className="pb-label" htmlFor="colors">{t('field.colors')}</label>
              <input id="colors" type="number" min={1} max={12} className="pb-input tabular-nums" value={colors} onChange={(e) => setColors(Math.max(1, Number(e.target.value)))} />
            </div>
          )}
          <div>
            <label className="pb-label" htmlFor="qty">{t('field.qty')}</label>
            <input id="qty" type="number" min={1} step={1} className="pb-input tabular-nums" value={qty || ''} onChange={(e) => setQty(Number(e.target.value))} />
          </div>
          <div>
            <label className="pb-label" htmlFor="due">{t('field.due')}</label>
            <input id="due" type="date" min={addDays(todayIso(), 5)} className="pb-input tabular-nums" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="pb-label" htmlFor="shipTo">{t('field.shipTo')}</label>
            <input id="shipTo" className="pb-input" value={shipTo} onChange={(e) => setShipTo(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="pb-label" htmlFor="notes">{t('field.notes')}</label>
            <textarea id="notes" rows={3} className="pb-input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <aside className="pb-card h-fit p-5">
          <p className="pb-eyebrow">{t('estimate.title')}</p>
          <p className="pb-figure mt-1 text-[30px] leading-none">
            {money(est.pricePerPiece, true)}
            <span className="ml-1 text-[14px] font-semibold text-muted-ink">{t('estimate.perPiece')}</span>
          </p>
          <dl className="mt-4 space-y-1.5 text-[14px]">
            <div className="flex justify-between"><dt className="text-muted-ink">{t('estimate.blank')}</dt><dd className="tabular-nums">{money(est.blankPerPiece, true)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-ink">{t('estimate.print')}</dt><dd className="tabular-nums">{money(est.printPerPiece, true)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-ink">{t('estimate.setup')}</dt><dd className="tabular-nums">{money(est.setup)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-[16px] font-bold text-navy"><dt>{t('estimate.total')}</dt><dd className="tabular-nums">{money(est.total)}</dd></div>
          </dl>
          {method === 'screen' && qty >= SETUP_WAIVED_AT && <p className="mt-2 text-[13px] text-emerald-700">{t('estimate.waived')}</p>}
          <p className="mt-3 text-[13px] text-muted-ink">{t('estimate.note')}</p>
          {error && <p className="mt-3 text-[13px] font-semibold text-red-700">{t('portal.new.required')}</p>}
          <button type="submit" className="pb-btn pb-btn-primary mt-4 w-full">{t('portal.new.submit')}</button>
        </aside>
      </form>
    </div>
  );
}
