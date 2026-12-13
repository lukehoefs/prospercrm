import { PartnerWorkspace } from '@/components/network/partner-workspace';

export default async function PartnerPage({ params }: { params: Promise<{ partnerId: string }> }) {
  const { partnerId } = await params;
  return <PartnerWorkspace partnerId={partnerId} />;
}
