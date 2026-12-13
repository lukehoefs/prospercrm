'use client';

import { usePathname } from 'next/navigation';
import { BrandHeader, useT } from '@/components/network/brand';
import { useNetwork } from '@/lib/network/store';

export function PartnerChrome() {
  const { t } = useT();
  const { partners } = useNetwork();
  const pathname = usePathname();
  const id = pathname.split('/')[2];
  const partner = partners.find((p) => p.id === id);
  return (
    <BrandHeader
      product={t('partner.product')}
      home={partner ? `/partner/${partner.id}` : '/partner'}
      right={
        partner && (
          <span className="hidden text-right text-[12px] leading-tight text-muted-ink md:block">
            {t('partner.eyebrow')}
            <br />
            <span className="font-semibold text-navy">{partner.name}</span>
          </span>
        )
      }
    />
  );
}
