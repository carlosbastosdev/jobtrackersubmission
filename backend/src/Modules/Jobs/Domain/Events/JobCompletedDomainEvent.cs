using JobTracker.SharedKernel.Domain;

namespace JobTracker.Modules.Jobs.Domain.Events;

/// <summary>Triggers invoice generation and customer notification (Part 3.1.4, Part 3.4).</summary>
public sealed record JobCompletedDomainEvent(Guid JobId, Guid OrganizationId, Guid CustomerId, DateTimeOffset CompletedAtUtc) : IDomainEvent
{
    public DateTimeOffset OccurredOnUtc { get; } = DateTimeOffset.UtcNow;
}
