namespace JobTracker.SharedKernel.Pagination;

/// <summary>
/// Cursor-paginated result set. `NextCursor` is null once the caller has
/// reached the last page — see Part 4.2 for why this project uses cursor
/// pagination instead of OFFSET for the jobs search query.
/// </summary>
public sealed class PagedList<T>
{
    public PagedList(IReadOnlyList<T> items, int pageSize, int totalCount, string? nextCursor)
    {
        Items = items;
        PageSize = pageSize;
        TotalCount = totalCount;
        NextCursor = nextCursor;
    }

    public IReadOnlyList<T> Items { get; }
    public int PageSize { get; }
    public int TotalCount { get; }
    public string? NextCursor { get; }
    public bool HasMore => NextCursor is not null;
}
