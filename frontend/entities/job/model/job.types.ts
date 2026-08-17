/**
 * Flat read-model shape returned by the backend's `SearchJobsQuery`
 * (see backend/src/Modules/Jobs/Application/Jobs/Queries/SearchJobs).
 * This is intentionally a "row-like" DTO — distinct from `JobState`,
 * which models the richer client-side state machine.
 */
export interface Job {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly status: JobStatus;
  readonly street: string;
  readonly city: string;
  readonly state: string;
  readonly zipCode: string;
  readonly scheduledDate: string | null;
  readonly assigneeId: string | null;
  readonly customerId: string;
  readonly organizationId: string;
  readonly photoCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type JobStatus = 'draft' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export interface JobFilters {
  readonly search: string;
  readonly statuses: JobStatus[];
  readonly dateFrom: string | null;
  readonly dateTo: string | null;
  readonly assigneeId: string | null;
}

export interface SortConfig {
  readonly field: keyof Job;
  readonly direction: 'asc' | 'desc';
}

export interface Pagination {
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly cursor: string | null;
}

export const DEFAULT_FILTERS: JobFilters = {
  search: '',
  statuses: [],
  dateFrom: null,
  dateTo: null,
  assigneeId: null,
};
