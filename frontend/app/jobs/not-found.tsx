import Link from 'next/link';

/** Part 2.1(4) — custom 404 for `/jobs/[id]` when the id doesn't resolve to a job. */
export default function JobNotFound() {
  return (
    <main className="mx-auto max-w-3xl p-6 text-center">
      <h1 className="mb-2 text-2xl font-semibold">Job not found</h1>
      <p className="mb-4 text-slate-600 dark:text-slate-300">
        This job doesn&apos;t exist, or it belongs to a different organization.
      </p>
      <Link href="/jobs" className="text-sm font-medium text-slate-900 underline dark:text-white">
        Back to jobs
      </Link>
    </main>
  );
}
