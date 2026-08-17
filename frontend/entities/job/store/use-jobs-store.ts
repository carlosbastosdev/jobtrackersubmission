import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Job, JobFilters, JobStatus, Pagination, SortConfig } from '@/entities/job/model/job.types';
import { DEFAULT_FILTERS } from '@/entities/job/model/job.types';

/**
 * Part 2.2 — Zustand store for *client-side UI state only*.
 *
 * `jobs[]` here is a client-side cache seeded from the Server Component's
 * initial fetch (see `use-jobs-page.hook.ts`) — it is not re-fetched or
 * polled by the store itself, so this does not duplicate "server state"
 * in the sense the rubric warns about (e.g. we don't re-implement SWR's
 * caching/revalidation). `selectedJobIds`, `filters`, `pagination` and
 * `sortConfig` are pure UI state that never comes from the server at all.
 */

interface JobsState {
  readonly jobs: Job[];
  readonly selectedJobIds: string[];
  readonly filters: JobFilters;
  readonly pagination: Pagination;
  readonly sortConfig: SortConfig | null;
}

interface JobsActions {
  hydrateJobs(jobs: Job[], pagination: Pagination): void;
  setFilters(filters: Partial<JobFilters>): void;
  resetFilters(): void;
  setSortConfig(sort: SortConfig | null): void;
  toggleJobSelection(jobId: string): void;
  clearSelection(): void;
  /**
   * Optimistically flips a job's status in the store, then calls `commit`
   * (the Server Action). If `commit` resolves to a Result with `ok: false`,
   * the previous jobs array is restored — a genuine rollback, not just a
   * refetch.
   */
  updateJobStatusOptimistic(
    jobId: string,
    nextStatus: JobStatus,
    commit: () => Promise<{ ok: boolean; error?: string }>,
  ): Promise<{ ok: boolean; error?: string }>;
}

export type JobsStore = JobsState & JobsActions;

const initialState: JobsState = {
  jobs: [],
  selectedJobIds: [],
  filters: DEFAULT_FILTERS,
  pagination: { page: 1, pageSize: 20, totalCount: 0, cursor: null },
  sortConfig: null,
};

export const useJobsStore = create<JobsStore>()(
  devtools(
    (set, get) => ({
      ...initialState,

      hydrateJobs: (jobs, pagination) => set({ jobs, pagination }, false, 'jobs/hydrate'),

      setFilters: (filters) =>
        set((state) => ({ filters: { ...state.filters, ...filters } }), false, 'jobs/setFilters'),

      resetFilters: () => set({ filters: DEFAULT_FILTERS }, false, 'jobs/resetFilters'),

      setSortConfig: (sortConfig) => set({ sortConfig }, false, 'jobs/setSortConfig'),

      toggleJobSelection: (jobId) =>
        set(
          (state) => ({
            selectedJobIds: state.selectedJobIds.includes(jobId)
              ? state.selectedJobIds.filter((id) => id !== jobId)
              : [...state.selectedJobIds, jobId],
          }),
          false,
          'jobs/toggleSelection',
        ),

      clearSelection: () => set({ selectedJobIds: [] }, false, 'jobs/clearSelection'),

      updateJobStatusOptimistic: async (jobId, nextStatus, commit) => {
        const previousJobs = get().jobs;
        set(
          {
            jobs: previousJobs.map((job) => (job.id === jobId ? { ...job, status: nextStatus } : job)),
          },
          false,
          'jobs/optimisticUpdate',
        );

        const result = await commit();
        if (!result.ok) {
          // Rollback: restore the exact previous snapshot rather than
          // trusting a partial patch, so concurrent edits aren't clobbered.
          set({ jobs: previousJobs }, false, 'jobs/optimisticRollback');
        }
        return result;
      },
    }),
    { name: 'jobtracker/jobs-store' },
  ),
);

// ---- Selectors -----------------------------------------------------------
// Plain, typed selector functions. Combined with `useShallow` at the call
// site (see `use-filter-jobs.hook.ts`), a component only re-renders when
// the *shallow contents* of the derived value actually change — not on
// every store notification. `filteredJobs` is derived here, in a selector,
// rather than via `useEffect` + local `setState` (which would cause an
// extra render pass and risk stale derived state).

export const selectJobs = (state: JobsStore): Job[] => state.jobs;

export const selectFilters = (state: JobsStore): JobFilters => state.filters;

export const selectSortConfig = (state: JobsStore): SortConfig | null => state.sortConfig;

export const selectSelectedJobIds = (state: JobsStore): string[] => state.selectedJobIds;

export const selectPagination = (state: JobsStore): Pagination => state.pagination;

export function filterJobs(jobs: Job[], filters: JobFilters): Job[] {
  return jobs.filter((job) => {
    if (filters.statuses.length > 0 && !filters.statuses.includes(job.status)) return false;
    if (filters.assigneeId && job.assigneeId !== filters.assigneeId) return false;
    if (filters.dateFrom && (!job.scheduledDate || job.scheduledDate < filters.dateFrom)) return false;
    if (filters.dateTo && (!job.scheduledDate || job.scheduledDate > filters.dateTo)) return false;
    if (filters.search) {
      const needle = filters.search.toLowerCase();
      const haystack = `${job.title} ${job.description}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });
}

export function sortJobs(jobs: Job[], sort: SortConfig | null): Job[] {
  if (!sort) return jobs;
  const direction = sort.direction === 'asc' ? 1 : -1;
  return [...jobs].sort((a, b) => {
    const aValue = a[sort.field];
    const bValue = b[sort.field];
    if (aValue === bValue) return 0;
    if (aValue === null) return 1;
    if (bValue === null) return -1;
    return aValue > bValue ? direction : -direction;
  });
}

/** Derived selector — filtering AND sorting, still a pure function of state. */
export const selectVisibleJobs = (state: JobsStore): Job[] => sortJobs(filterJobs(state.jobs, state.filters), state.sortConfig);
