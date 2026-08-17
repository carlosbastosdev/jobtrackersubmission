using JobTracker.Modules.Jobs.Domain.Aggregates;

namespace JobTracker.Modules.Jobs.Application.Jobs.Queries.SearchJobs;

internal static class JobResponseMapper
{
    public static JobResponse ToResponse(this Job job) => new(
        job.Id,
        job.Title,
        job.Description,
        job.Status.ToString(),
        job.Address.Street,
        job.Address.City,
        job.Address.State,
        job.Address.ZipCode,
        job.Address.Latitude,
        job.Address.Longitude,
        job.ScheduledDate,
        job.AssigneeId,
        job.CustomerId,
        job.OrganizationId,
        job.Photos.Count,
        job.CreatedAtUtc,
        job.UpdatedAtUtc);
}
