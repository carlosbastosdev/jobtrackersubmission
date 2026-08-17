import 'server-only';
import { backendFetch, BackendRequestError } from '@/shared/lib/http/backend-client';
import { err, ok } from '@/shared/lib/result/result';
import type { Result } from '@/shared/lib/result/result';
import type { Job } from '@/entities/job/model/job.types';
import type {
  CompleteJobInput,
  CreateJobInput,
  IJobsRepository,
  PagedResult,
  SearchJobsParams,
} from '@/application/ports/jobs-repository.port';

/**
 * Infrastructure adapter — the only place in the frontend that knows the
 * .NET backend's wire format. Implements the `IJobsRepository` port so it
 * can be swapped (e.g. for `InMemoryJobsRepository` in tests) without any
 * change to `application/use-cases/*` or the Server Components/Actions
 * that consume the use cases.
 */
export class HttpJobsRepository implements IJobsRepository {
  async search(params: SearchJobsParams): Promise<Result<PagedResult<Job>, string>> {
    try {
      const query = new URLSearchParams();
      if (params.filters.search) query.set('search', params.filters.search);
      for (const status of params.filters.statuses ?? []) query.append('status', status);
      if (params.filters.dateFrom) query.set('dateFrom', params.filters.dateFrom);
      if (params.filters.dateTo) query.set('dateTo', params.filters.dateTo);
      if (params.filters.assigneeId) query.set('assigneeId', params.filters.assigneeId);
      if (params.sort) query.set('sort', `${params.sort.field}:${params.sort.direction}`);
      if (params.cursor) query.set('cursor', params.cursor);
      query.set('pageSize', String(params.pageSize ?? 20));

      const data = await backendFetch<PagedResult<Job>>(`/api/v1/jobs?${query.toString()}`, {
        organizationId: params.organizationId,
      });
      return ok(data);
    } catch (error) {
      return err(toMessage(error));
    }
  }

  async getById(organizationId: string, jobId: string): Promise<Result<Job, string>> {
    try {
      const data = await backendFetch<Job>(`/api/v1/jobs/${jobId}`, { organizationId });
      return ok(data);
    } catch (error) {
      return err(toMessage(error));
    }
  }

  async create(input: CreateJobInput): Promise<Result<{ id: string }, string>> {
    try {
      const data = await backendFetch<{ id: string }>('/api/v1/jobs', {
        method: 'POST',
        body: input,
        organizationId: input.organizationId,
      });
      return ok(data);
    } catch (error) {
      return err(toMessage(error));
    }
  }

  async complete(input: CompleteJobInput): Promise<Result<void, string>> {
    try {
      await backendFetch<void>(`/api/v1/jobs/${input.jobId}/complete`, {
        method: 'POST',
        body: { signatureUrl: input.signatureUrl },
        organizationId: input.organizationId,
      });
      return ok(undefined);
    } catch (error) {
      return err(toMessage(error));
    }
  }
}

function toMessage(error: unknown): string {
  if (error instanceof BackendRequestError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Unknown error contacting the backend.';
}
