using JobTracker.Modules.Jobs.Domain.Enums;
using JobTracker.SharedKernel.Pagination;
using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;

public sealed record SearchJobsQuery(
    Guid OrganizationId,
    string? SearchText,
    IReadOnlyCollection<JobStatus>? Statuses,
    DateTimeOffset? DateFrom,
    DateTimeOffset? DateTo,
    Guid? AssigneeId,
    string? Cursor,
    int PageSize) : IRequest<Result<PagedList<JobResponse>>>;
