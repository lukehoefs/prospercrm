'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Pill, SectionHeader, useT } from '@/components/network/brand';
import { useNetwork } from '@/lib/network/store';

export default function PartnerPickPage() {
  const { partners, jobs } = useNetwork();
  const { t } = useT();
  return (
    <div className="space-y-6">
      <SectionHeader eyebrow={t('partner.eyebrow')} title={t('partner.pick.title')} description={t('partner.pick.desc')} />
      <div className="pb-card divide-y divide-[var(--line)]">
        {partners
          .filter((p) => p.tier !== 'paused')
          .map((p) => {
            const offers = jobs.filter(
              (j) => j.route.kind === 'partner' && j.route.partnerId === p.id && j.route.offer === 'offered',
            ).length;
            return (
              <Link key={p.id} href={`/partner/${p.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-surface-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy">{p.name}</p>
                  <p className="text-[13px] text-muted-ink">{p.city}</p>
                </div>
                {offers > 0 && <Pill tone="info">{offers} {t('partner.tile.offers').toLowerCase()}</Pill>}
                <ChevronRight className="size-4 text-muted-ink" />
              </Link>
            );
          })}
      </div>
    </div>
  );
}
