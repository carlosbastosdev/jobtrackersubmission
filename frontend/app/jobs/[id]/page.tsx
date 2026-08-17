import 'server-only';
import { notFound } from 'next/navigation';
import { container } from '@/application/di/container';
import { JobStatusBadge } from '@/presentation/views/jobs/components/atoms/job-status-badge.component';
import { DEMO_ORGANIZATION_ID } from '@/shared/config/tenant';

export const dynamic = 'force-dynamic';

interface JobDetailPageProps {
  readonly params: Promise<{ id: string }>;
}

/** Drives `app/jobs/not-found.tsx` (Part 2.1.4) for an unknown/invalid job id. */
export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { id } = await params;
  const result = await container.getJobUseCase.execute(DEMO_ORGANIZATION_ID, id);

  if (!result.ok) {
    notFound();
  }

  const job = result.value;

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="mb-2 text-2xl font-semibold">{job.title}</h1>
      <JobStatusBadge status={job.status} />
      <p className="mt-4 text-slate-600 dark:text-slate-300">{job.description}</p>
      <dl className="mt-6 grid grid-cols-2 gap-2 text-sm">
        <dt className="text-slate-500">Address</dt>
        <dd>
          {job.street}, {job.city}, {job.state} {job.zipCode}
        </dd>
        <dt className="text-slate-500">Customer ID</dt>
        <dd>{job.customerId}</dd>
        <dt className="text-slate-500">Photos</dt>
        <dd>{job.photoCount}</dd>
      </dl>
    </main>
  );
}
