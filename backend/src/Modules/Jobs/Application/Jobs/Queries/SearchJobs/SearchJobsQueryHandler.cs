using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.SharedKernel.Pagination;
using JobTracker.SharedKernel.Results;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;

/// <summary>
/// Part 3.2(3) — delegates to the repository's read-optimized `SearchAsync`
/// (no-tracking, projected — see `JobRepository.Search.cs`), then maps
/// domain aggregates to the `JobResponse` read model. Pure read path: no
/// `IUnitOfWork`, no mutation, so there's nothing to save.
/// </summary>
internal sealed class SearchJobsQueryHandler(IJobRepository jobRepository)
    : IRequestHandler<SearchJobsQuery, Result<PagedList<JobResponse>>>
{
    public async Task<Result<PagedList<JobResponse>>> Handle(SearchJobsQuery request, CancellationToken cancellationToken)
    {
        var criteria = new JobSearchCriteria(
            request.OrganizationId,
            request.SearchText,
            request.Statuses,
            request.DateFrom,
            request.DateTo,
            request.AssigneeId,
            request.Cursor,
            request.PageSize);

        var page = await jobRepository.SearchAsync(criteria, cancellationToken);
        var items = page.Items.Select(JobResponseMapper.ToResponse).ToList();

        return Result.Success(new PagedList<JobResponse>(items, page.PageSize, page.TotalCount, page.NextCursor));
    }
}
