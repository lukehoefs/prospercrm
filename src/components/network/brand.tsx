'use client';

// Prosper-brand chrome and parts shared by the customer portal and the
// partner workspace. Mirrors prosper-customer-portal's DESIGN.md: navy
// identity, one royal accent, warm paper, uppercase eyebrows, tabular figures.

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Check } from 'lucide-react';
import { translate } from '@/lib/network/i18n';
import { STEPS, customerStep } from '@/lib/network/stages';
import { setLocale, useNetwork } from '@/lib/network/store';
import type { Stage } from '@/lib/network/types';
import { cn } from '@/lib/utils';

export function useT() {
  const { locale } = useNetwork();
  return {
    locale,
    t: (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
  };
}

export function BrandHeader({
  product,
  home,
  nav = [],
  right,
}: {
  product: string;
  home: string;
  nav?: { href: string; label: string; exact?: boolean }[];
  right?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { locale, t } = useT();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-5 px-4 sm:px-6">
        <Link href={home} className="flex shrink-0 items-center gap-2.5">
          <Image src="/prosper-logo.svg" alt="Prosper Manufacturing" width={101} height={28} className="h-6 w-auto" />
          <span className="hidden border-l border-line pl-2.5 text-[13px] font-semibold text-muted-ink sm:inline">
            {product}
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          {nav.map((n) => {
            const active = n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + '/');
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  'relative rounded px-2.5 py-1.5 text-[14px] font-semibold transition-colors',
                  active ? 'text-navy' : 'text-muted-ink hover:text-navy',
                )}
              >
                {n.label}
                {active && <span className="absolute inset-x-2.5 -bottom-[11px] h-[3px] rounded-full bg-royal" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {right}
          <button
            type="button"
            onClick={() => setLocale(locale === 'en' ? 'es' : 'en')}
            className="rounded border border-line px-2 py-1 text-[12px] font-semibold text-muted-ink hover:text-navy"
          >
            {t('lang.toggle')}
          </button>
        </div>
      </div>
    </header>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="pb-eyebrow">{eyebrow}</p>}
        <h1 className="mt-0.5 text-[26px] font-bold leading-tight tracking-tight text-navy">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[15px] text-muted-ink">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Tile({
  label,
  value,
  sub,
  primary,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <div className={cn('pb-card p-4', primary && 'ring-2 ring-royal/20')}>
      <p className="pb-eyebrow">{label}</p>
      <p className="pb-figure mt-1 text-[24px] leading-tight">{value}</p>
      {sub && <p className="mt-0.5 text-[13px] text-muted-ink">{sub}</p>}
    </div>
  );
}

/** Plan › Prep › Print › Ship › Done, the customer portal's order steps. */
export function StepChevrons({ stage, compact }: { stage: Stage; compact?: boolean }) {
  const { t } = useT();
  const { step, detail } = customerStep(stage);
  const at = STEPS.indexOf(step);
  const done = stage === 'delivered';
  if (compact) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="flex gap-0.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={cn(
                'h-1.5 w-3.5 rounded-full',
                i < at || done ? 'bg-navy' : i === at ? 'bg-royal' : 'bg-line',
              )}
            />
          ))}
        </span>
        <span className="text-[13px] font-semibold text-navy">
          {t(`step.${step}`)}
          <span className="font-normal text-muted-ink"> · {t(detail)}</span>
        </span>
      </span>
    );
  }
  return (
    <div>
      <ol className="flex w-full overflow-hidden rounded border border-line">
        {STEPS.map((s, i) => {
          const isDone = i < at || done;
          const isNow = i === at && !done;
          return (
            <li
              key={s}
              className={cn(
                'relative flex flex-1 items-center justify-center gap-1.5 py-2 text-[13px] font-semibold',
                isDone && 'bg-navy text-white',
                isNow && 'bg-royal text-white',
                !isDone && !isNow && 'bg-surface text-muted-ink',
                i > 0 && 'border-l border-white/30',
              )}
            >
              {isDone && <Check className="size-3.5" />}
              {t(`step.${s}`)}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[14px] text-navy">
        <span className="font-semibold">{t(`step.${step}`)}</span>
        <span className="text-muted-ink"> · {t(detail)}</span>
      </p>
    </div>
  );
}

const PILL = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-blue-50 text-blue-800 border-blue-200',
  warn: 'bg-amber-50 text-amber-900 border-amber-200',
  good: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  bad: 'bg-red-50 text-red-800 border-red-200',
  brand: 'bg-[#0b1f3a] text-white border-[#0b1f3a]',
} as const;

export function Pill({ tone = 'neutral', children }: { tone?: keyof typeof PILL; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-[3px] border px-1.5 py-0.5 text-[12px] font-semibold', PILL[tone])}>
      {children}
    </span>
  );
}

export function money(n: number, cents = false) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(n);
}
