import 'server-only';
import type { IJobsRepository } from '@/application/ports/jobs-repository.port';
import type { Result } from '@/shared/lib/result/result';
import type { Job } from '@/entities/job/model/job.types';

export class GetJobUseCase {
  constructor(private readonly jobsRepository: IJobsRepository) {}

  execute(organizationId: string, jobId: string): Promise<Result<Job, string>> {
    return this.jobsRepository.getById(organizationId, jobId);
  }
}
