namespace JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;

/// <summary>Read-model DTO — the API/frontend never sees the `Job` aggregate directly.</summary>
public sealed record JobResponse(
    Guid Id,
    string Title,
    string Description,
    string Status,
    string Street,
    string City,
    string State,
    string ZipCode,
    double? Latitude,
    double? Longitude,
    DateTimeOffset? ScheduledDate,
    Guid? AssigneeId,
    Guid CustomerId,
    Guid OrganizationId,
    int PhotoCount,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset UpdatedAtUtc);
