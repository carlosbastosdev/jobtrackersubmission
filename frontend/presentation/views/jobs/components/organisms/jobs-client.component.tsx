'use client';

import { Button } from '@/shared/ui/atoms/button.component';
import { ErrorBoundary } from '@/shared/ui/error-boundary/error-boundary.component';
import type { Job, Pagination } from '@/entities/job/model/job.types';
import { FilterBar } from '../../features/filter-jobs';
import { CreateJobModal } from '../../features/create-job';
import { CompleteJobModal } from '../../features/complete-job';
import { useJobsPage } from '../../hooks/use-jobs-page.hook';
import { JobsTable } from './jobs-table.component';

interface JobsClientProps {
  readonly initialJobs: Job[];
  readonly initialPagination: Pagination;
}

/**
 * Part 2.1(6) — thin shell: no state, no handlers defined here. Everything
 * comes from `useJobsPage`, which orchestrates the filter-jobs,
 * create-job and complete-job slices.
 */
export function JobsClient({ initialJobs, initialPagination }: JobsClientProps) {
  const page = useJobsPage({ initialJobs, initialPagination });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-6 text-sm text-slate-600 dark:text-slate-300" data-testid="jobs-stats">
          <span>Total: {page.stats.total}</span>
          <span>In progress: {page.stats.inProgress}</span>
          <span>Completed: {page.stats.completed}</span>
        </div>
        <Button data-testid="open-create-job" onClick={page.create.open}>
          + New job
        </Button>
      </div>

      <FilterBar filters={page.filter.filters} onChange={page.filter.setFilters}>
        <FilterBar.Search />
        <FilterBar.Status />
        <FilterBar.DateRange />
      </FilterBar>

      <ErrorBoundary
        onError={(error) => console.error('[jobs-table] render error:', error)}
        fallback={(error, reset) => (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>Something went wrong rendering the job list: {error.message}</p>
            <Button variant="danger" className="mt-2" onClick={reset}>
              Try again
            </Button>
          </div>
        )}
      >
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <JobsTable
            jobs={page.visibleJobs}
            selectedJobIds={page.selectedJobIds}
            sortConfig={page.sortConfig}
            onToggleSelect={page.onToggleSelect}
            onSort={page.onSort}
            onCompleteRequested={page.complete.open}
          />
        </div>
      </ErrorBoundary>

      <p className="text-xs text-slate-400">
        Page {page.pagination.page} · {page.pagination.totalCount} total job(s)
      </p>

      <CreateJobModal
        open={page.create.isOpen}
        onClose={page.create.close}
        onCreated={() => {
          page.create.close();
          page.create.onCreated();
        }}
      />

      <CompleteJobModal
        job={page.complete.job}
        isSubmitting={page.complete.isSubmitting}
        error={page.complete.error}
        onConfirm={page.complete.confirm}
        onClose={page.complete.close}
      />
    </div>
  );
}
