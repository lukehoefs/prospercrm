import type { Metadata } from 'next';
import { ClientOnly } from '@/components/network/client-only';
import { PortalChrome } from '@/components/network/portal-chrome';

export const metadata: Metadata = {
  title: 'Prosper Manufacturing — Customer Portal',
  description: 'Order, track and receive everything Prosper makes for you.',
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="prosper-brand min-h-screen">
      <PortalChrome />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <ClientOnly>{children}</ClientOnly>
      </main>
    </div>
  );
}
