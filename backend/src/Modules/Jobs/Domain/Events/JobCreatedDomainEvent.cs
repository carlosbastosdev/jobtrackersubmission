using JobTracker.SharedKernel.Domain;

namespace JobTracker.Modules.Jobs.Domain.Events;

/// <summary>Triggers a notification to the assigned crew (Part 3.1.4) — a no-op if `AssigneeId` is null.</summary>
public sealed record JobCreatedDomainEvent(Guid JobId, Guid OrganizationId, Guid? AssigneeId) : IDomainEvent
{
    public DateTimeOffset OccurredOnUtc { get; } = DateTimeOffset.UtcNow;
}
