import 'server-only';
import { HttpJobsRepository } from '@/application/adapters/http-jobs-repository';
import type { IJobsRepository } from '@/application/ports/jobs-repository.port';
import { SearchJobsUseCase } from '@/application/use-cases/search-jobs.use-case';
import { CreateJobUseCase } from '@/application/use-cases/create-job.use-case';
import { CompleteJobUseCase } from '@/application/use-cases/complete-job.use-case';
import { GetJobUseCase } from '@/application/use-cases/get-job.use-case';

/**
 * Minimal composition root for the Next.js server runtime.
 *
 * A full DI framework (InversifyJS, tsyringe, ...) is overkill for a
 * handful of server-only use cases — Server Components are already
 * request-scoped functions, so a small lazily-instantiated singleton
 * container gives the same benefit (swap an implementation in one place;
 * consumers depend on interfaces, never on `HttpJobsRepository` directly)
 * without the decorator/reflect-metadata overhead.
 */
class Container {
  private jobsRepositoryInstance: IJobsRepository | undefined;

  get jobsRepository(): IJobsRepository {
    if (!this.jobsRepositoryInstance) {
      this.jobsRepositoryInstance = new HttpJobsRepository();
    }
    return this.jobsRepositoryInstance;
  }

  get searchJobsUseCase(): SearchJobsUseCase {
    return new SearchJobsUseCase(this.jobsRepository);
  }

  get createJobUseCase(): CreateJobUseCase {
    return new CreateJobUseCase(this.jobsRepository);
  }

  get completeJobUseCase(): CompleteJobUseCase {
    return new CompleteJobUseCase(this.jobsRepository);
  }

  get getJobUseCase(): GetJobUseCase {
    return new GetJobUseCase(this.jobsRepository);
  }
}

export const container = new Container();
