import 'server-only';
import type { CreateJobInput, IJobsRepository } from '@/application/ports/jobs-repository.port';
import type { Result } from '@/shared/lib/result/result';

export class CreateJobUseCase {
  constructor(private readonly jobsRepository: IJobsRepository) {}

  execute(input: CreateJobInput): Promise<Result<{ id: string }, string>> {
    return this.jobsRepository.create(input);
  }
}
