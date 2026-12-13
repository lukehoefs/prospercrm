import { JobRouting } from '@/components/network/job-routing';

export default async function NetworkJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobRouting id={id} />;
}
