import { JobsListSkeleton } from '@/presentation/views/jobs/components/atoms/jobs-list-skeleton.component';

/** Part 2.1(2) — route-level loading UI, shown during navigation to `/jobs`. */
export default function JobsLoading() {
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">Jobs</h1>
      <JobsListSkeleton />
    </main>
  );
}
