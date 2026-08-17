'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useShallow } from 'zustand/react/shallow';
import {
  selectPagination,
  selectSelectedJobIds,
  selectSortConfig,
  selectVisibleJobs,
  useJobsStore,
} from '@/entities/job/store/use-jobs-store';
import type { Job, Pagination } from '@/entities/job/model/job.types';
import { useFilterJobs } from '../features/filter-jobs';
import { useCompleteJob } from '../features/complete-job';

export interface UseJobsPageParams {
  readonly initialJobs: Job[];
  readonly initialPagination: Pagination;
}

/**
 * Orchestrates every feature slice for the `/jobs` view. `jobs-client.component.tsx`
 * calls only this hook and stays a thin shell — it never touches the store,
 * a feature hook, or `useState` directly.
 */
export function useJobsPage({ initialJobs, initialPagination }: UseJobsPageParams) {
  const router = useRouter();
  const hydrateJobs = useJobsStore((state) => state.hydrateJobs);

  // Sync the client store from the Server Component's props whenever THEY
  // change — on first mount, and again after `router.refresh()` re-runs
  // `JobsData` (see the `create`/`complete` mutation handlers below) and
  // passes a fresh `initialJobs` array down. This mirrors server-sourced
  // data into client state for the optimistic-update store; it is not
  // computing derived state (that's `selectVisibleJobs`, Part 2.2(3)),
  // it's the one legitimate use of `useEffect` for prop->state sync.
  useEffect(() => {
    hydrateJobs(initialJobs, initialPagination);
  }, [initialJobs, initialPagination, hydrateJobs]);

  const visibleJobs = useJobsStore(useShallow(selectVisibleJobs));
  const pagination = useJobsStore(useShallow(selectPagination));
  const sortConfig = useJobsStore(useShallow(selectSortConfig));
  const selectedJobIds = useJobsStore(useShallow(selectSelectedJobIds));
  const setSortConfig = useJobsStore((state) => state.setSortConfig);
  const toggleJobSelection = useJobsStore((state) => state.toggleJobSelection);

  const filterJobsSlice = useFilterJobs();
  const completeJobSlice = useCompleteJob();

  const [isCreateModalOpen, setCreateModalOpen] = useState(false);

  // Part 2.3(4) — useMemo for derived state: only recomputed when the
  // visible set of jobs actually changes.
  const stats = useMemo(() => {
    const completed = visibleJobs.filter((job) => job.status === 'completed').length;
    const inProgress = visibleJobs.filter((job) => job.status === 'in_progress').length;
    return { total: visibleJobs.length, completed, inProgress };
  }, [visibleJobs]);

  const jobBeingCompleted = useMemo(
    () => visibleJobs.find((job) => job.id === completeJobSlice.openJobId) ?? null,
    [visibleJobs, completeJobSlice.openJobId],
  );

  function onSort(field: keyof Job) {
    setSortConfig(
      sortConfig?.field === field ? { field, direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' } : { field, direction: 'asc' },
    );
  }

  return {
    visibleJobs,
    pagination,
    sortConfig,
    selectedJobIds,
    stats,
    onSort,
    onToggleSelect: toggleJobSelection,
    filter: filterJobsSlice,
    complete: { ...completeJobSlice, job: jobBeingCompleted },
    create: {
      isOpen: isCreateModalOpen,
      open: () => setCreateModalOpen(true),
      close: () => setCreateModalOpen(false),
      // Re-runs the Server Component (`app/jobs/page.tsx`'s `JobsData`)
      // after `createJobAction`'s `revalidatePath('/jobs')` invalidates
      // the cache, so the newly created job shows up without a full
      // page reload — the effect above then re-hydrates the store from
      // the fresh props.
      onCreated: () => router.refresh(),
    },
  };
}
