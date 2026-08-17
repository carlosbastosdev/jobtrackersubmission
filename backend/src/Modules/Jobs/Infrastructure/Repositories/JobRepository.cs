using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.Modules.Jobs.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace JobTracker.Modules.Jobs.Infrastructure.Repositories;

/// <summary>
/// Part 3.3(1) — split into partial classes by responsibility: this file
/// is the "write side" (get-for-mutation, add); <see cref="JobRepository.Search"/>
/// (JobRepository.Search.cs) is the read-optimized side. Both partials
/// share the same DI-injected <see cref="JobsDbContext"/> field.
/// </summary>
internal sealed partial class JobRepository(JobsDbContext dbContext) : IJobRepository
{
    public Task<Job?> GetByIdAsync(Guid organizationId, Guid jobId, CancellationToken cancellationToken = default) =>
        dbContext.Jobs
            .FirstOrDefaultAsync(j => j.OrganizationId == organizationId && j.Id == jobId, cancellationToken);

    public async Task AddAsync(Job job, CancellationToken cancellationToken = default) =>
        await dbContext.Jobs.AddAsync(job, cancellationToken);
}
