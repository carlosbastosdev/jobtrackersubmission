import 'server-only';
import type { IJobsRepository, PagedResult, SearchJobsParams } from '@/application/ports/jobs-repository.port';
import type { Result } from '@/shared/lib/result/result';
import type { Job } from '@/entities/job/model/job.types';

/**
 * Part 2.1 — `app/jobs/page.tsx` calls this use case (resolved from the DI
 * container), NOT a Server Action, to fetch the initial job list. Server
 * Actions in this codebase are reserved for mutations (see
 * `features/create-job/actions` and `features/complete-job/actions`).
 */
export class SearchJobsUseCase {
  constructor(private readonly jobsRepository: IJobsRepository) {}

  execute(params: SearchJobsParams): Promise<Result<PagedResult<Job>, string>> {
    return this.jobsRepository.search(params);
  }
}
