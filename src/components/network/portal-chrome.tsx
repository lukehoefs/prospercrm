'use client';

import { BrandHeader, useT } from '@/components/network/brand';
import { CUSTOMERS, PORTAL_CUSTOMER_ID } from '@/lib/network/seed';

export function PortalChrome() {
  const { t } = useT();
  const customer = CUSTOMERS.find((c) => c.id === PORTAL_CUSTOMER_ID)!;
  return (
    <BrandHeader
      product={t('portal.product')}
      home="/portal"
      nav={[
        { href: '/portal', label: t('portal.nav.overview'), exact: true },
        { href: '/portal/orders/new', label: t('portal.nav.new') },
      ]}
      right={
        <span className="hidden text-right text-[12px] leading-tight text-muted-ink md:block">
          {t('portal.viewingAs')}
          <br />
          <span className="font-semibold text-navy">
            {customer.contact} · {customer.name}
          </span>
        </span>
      }
    />
  );
}
