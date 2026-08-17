import type { Job, JobFilters, Pagination, SortConfig } from '@/entities/job/model/job.types';
import type { Result } from '@/shared/lib/result/result';

export interface PagedResult<T> {
  readonly items: T[];
  readonly pagination: Pagination;
}

export interface SearchJobsParams {
  readonly organizationId: string;
  readonly filters: Partial<JobFilters>;
  readonly sort?: SortConfig;
  readonly cursor?: string | null;
  readonly pageSize?: number;
}

export interface CreateJobInput {
  readonly organizationId: string;
  readonly title: string;
  readonly description: string;
  readonly street: string;
  readonly city: string;
  readonly state: string;
  readonly zipCode: string;
  readonly customerId: string;
  readonly scheduledDate?: string;
  readonly assigneeId?: string;
}

export interface CompleteJobInput {
  readonly organizationId: string;
  readonly jobId: string;
  readonly signatureUrl: string;
}

/**
 * Port (Dependency Inversion) — the presentation layer and use cases
 * depend on this interface only. `application/adapters/http-jobs-repository.ts`
 * is the concrete adapter registered in the DI container; a test can
 * register an in-memory fake instead without touching any consumer.
 */
export interface IJobsRepository {
  search(params: SearchJobsParams): Promise<Result<PagedResult<Job>, string>>;
  getById(organizationId: string, jobId: string): Promise<Result<Job, string>>;
  create(input: CreateJobInput): Promise<Result<{ id: string }, string>>;
  complete(input: CompleteJobInput): Promise<Result<void, string>>;
}
