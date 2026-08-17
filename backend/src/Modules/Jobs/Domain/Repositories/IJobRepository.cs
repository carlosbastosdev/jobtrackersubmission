using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.Enums;
using JobTracker.SharedKernel.Pagination;

namespace JobTracker.Modules.Jobs.Domain.Repositories;

public sealed record JobSearchCriteria(
    Guid OrganizationId,
    string? SearchText,
    IReadOnlyCollection<JobStatus>? Statuses,
    DateTimeOffset? DateFrom,
    DateTimeOffset? DateTo,
    Guid? AssigneeId,
    string? Cursor,
    int PageSize);

/// <summary>
/// Part 3.3(1) — domain-owned repository contract; `JobRepository`
/// (Infrastructure) is the only implementation, wired through DI so
/// Application handlers depend on this interface, never on EF Core.
/// </summary>
public interface IJobRepository
{
    Task<Job?> GetByIdAsync(Guid organizationId, Guid jobId, CancellationToken cancellationToken = default);

    Task AddAsync(Job job, CancellationToken cancellationToken = default);

    /// <summary>Read-optimized search — see `JobRepository.Search.cs` for the no-tracking, projected implementation.</summary>
    Task<PagedList<Job>> SearchAsync(JobSearchCriteria criteria, CancellationToken cancellationToken = default);
}
