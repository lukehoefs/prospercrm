import type { Metadata } from 'next';
import { ClientOnly } from '@/components/network/client-only';
import { PartnerChrome } from '@/components/network/partner-chrome';

export const metadata: Metadata = {
  title: 'Prosper Manufacturing — Partner Workspace',
  description: 'Job offers, production updates and payouts for Prosper partner shops.',
};

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="prosper-brand min-h-screen">
      <PartnerChrome />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <ClientOnly>{children}</ClientOnly>
      </main>
    </div>
  );
}
