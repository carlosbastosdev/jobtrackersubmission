'use client';

import { useShallow } from 'zustand/react/shallow';
import { selectFilters, useJobsStore } from '@/entities/job/store/use-jobs-store';
import type { JobFilters } from '@/entities/job/model/job.types';

export interface UseFilterJobsResult {
  readonly filters: JobFilters;
  readonly setFilters: (patch: Partial<JobFilters>) => void;
  readonly resetFilters: () => void;
}

/** All filter state/handlers live here — `job-filter-bar.component.tsx` is a pure view. */
export function useFilterJobs(): UseFilterJobsResult {
  const filters = useJobsStore(useShallow(selectFilters));
  const setFilters = useJobsStore((state) => state.setFilters);
  const resetFilters = useJobsStore((state) => state.resetFilters);

  return { filters, setFilters, resetFilters };
}
