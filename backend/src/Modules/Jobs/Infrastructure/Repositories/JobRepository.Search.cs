using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.SharedKernel.Pagination;
using Microsoft.EntityFrameworkCore;

namespace JobTracker.Modules.Jobs.Infrastructure.Repositories;

/// <summary>
/// Part 3.2(3)/4.2 — the "read side" partial: `AsNoTracking` (no change
/// tracking overhead for a query result that's immediately mapped to a
/// DTO and discarded) and cursor-based pagination instead of OFFSET (see
/// README Part 4.2 for why: OFFSET forces PostgreSQL to walk and discard
/// every skipped row — O(offset) — while a keyset/cursor predicate on an
/// indexed column is O(log n) via the index seek).
/// </summary>
internal sealed partial class JobRepository
{
    public async Task<PagedList<Job>> SearchAsync(JobSearchCriteria criteria, CancellationToken cancellationToken = default)
    {
        var query = dbContext.Jobs
            .AsNoTracking()
            .Where(j => j.OrganizationId == criteria.OrganizationId);

        if (!string.IsNullOrWhiteSpace(criteria.SearchText))
        {
            var pattern = $"%{criteria.SearchText}%";
            query = query.Where(j => EF.Functions.ILike(j.Title, pattern) || EF.Functions.ILike(j.Description, pattern));
        }

        if (criteria.Statuses is { Count: > 0 })
        {
            query = query.Where(j => criteria.Statuses.Contains(j.Status));
        }

        if (criteria.DateFrom is not null)
        {
            query = query.Where(j => j.ScheduledDate >= criteria.DateFrom);
        }

        if (criteria.DateTo is not null)
        {
            query = query.Where(j => j.ScheduledDate <= criteria.DateTo);
        }

        if (criteria.AssigneeId is not null)
        {
            query = query.Where(j => j.AssigneeId == criteria.AssigneeId);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var (afterCreatedAt, afterId) = CursorCodec.Decode(criteria.Cursor);
        if (afterCreatedAt is not null && afterId is not null)
        {
            query = query.Where(j =>
                j.CreatedAtUtc < afterCreatedAt ||
                (j.CreatedAtUtc == afterCreatedAt && j.Id.CompareTo(afterId.Value) < 0));
        }

        var pageSize = criteria.PageSize <= 0 ? 20 : criteria.PageSize;

        var items = await query
            .OrderByDescending(j => j.CreatedAtUtc)
            .ThenByDescending(j => j.Id)
            .Take(pageSize + 1)
            .ToListAsync(cancellationToken);

        var hasMore = items.Count > pageSize;
        var pageItems = hasMore ? items.Take(pageSize).ToList() : items;

        var nextCursor = hasMore ? CursorCodec.Encode(pageItems[^1].CreatedAtUtc, pageItems[^1].Id) : null;

        return new PagedList<Job>(pageItems, pageSize, totalCount, nextCursor);
    }
}
