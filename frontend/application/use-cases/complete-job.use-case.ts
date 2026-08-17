import 'server-only';
import type { CompleteJobInput, IJobsRepository } from '@/application/ports/jobs-repository.port';
import type { Result } from '@/shared/lib/result/result';

export class CompleteJobUseCase {
  constructor(private readonly jobsRepository: IJobsRepository) {}

  execute(input: CompleteJobInput): Promise<Result<void, string>> {
    return this.jobsRepository.complete(input);
  }
}
