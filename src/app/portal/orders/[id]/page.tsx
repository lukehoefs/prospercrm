import { PortalOrder } from '@/components/network/portal-order';

export default async function PortalOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PortalOrder id={id} />;
}
