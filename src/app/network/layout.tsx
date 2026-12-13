import type { Metadata } from 'next';
import { ClientOnly } from '@/components/network/client-only';

export const metadata: Metadata = {
  title: 'Prosper Command — Network',
};

export default function NetworkLayout({ children }: { children: React.ReactNode }) {
  return <ClientOnly>{children}</ClientOnly>;
}
