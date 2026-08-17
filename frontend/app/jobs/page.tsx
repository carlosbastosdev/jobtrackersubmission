import 'server-only';
import { Suspense } from 'react';
import { container } from '@/application/di/container';
import { JobsClient } from '@/presentation/views/jobs';
import { JobsListSkeleton } from '@/presentation/views/jobs/components/atoms/jobs-list-skeleton.component';
import { DEMO_ORGANIZATION_ID } from '@/shared/config/tenant';

// Backend availability can't be known at build time (this is a live,
// per-tenant read), so this route is explicitly dynamic rather than
// letting `next build` attempt static generation against it.
export const dynamic = 'force-dynamic';

/**
 * Part 2.1(1) — the async data-fetching boundary. Kept as a small
 * component (rather than inlined in the default export) so `<Suspense>`
 * has something that actually suspends: `JobsPage` itself renders
 * synchronously and immediately shows the skeleton fallback while this
 * component awaits the use case.
 */
async function JobsData() {
  const result = await container.searchJobsUseCase.execute({
    organizationId: DEMO_ORGANIZATION_ID,
    filters: {},
    pageSize: 50,
  });

  if (!result.ok) {
    // Caught by `app/jobs/error.tsx`.
    throw new Error(result.error);
  }

  return <JobsClient initialJobs={result.value.items} initialPagination={result.value.pagination} />;
}

export default function JobsPage() {
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">Jobs</h1>
      <Suspense fallback={<JobsListSkeleton />}>
        <JobsData />
      </Suspense>
    </main>
  );
}
