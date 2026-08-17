namespace JobTracker.SharedKernel.Domain;

/// <summary>
/// Marker interface for a domain event raised by an <see cref="AggregateRoot{TId}"/>.
/// Deliberately framework-agnostic (no MediatR/INotification dependency) so the
/// Domain layer of every module stays free of application/infrastructure concerns —
/// see JobTracker.Modules.Jobs.Application.EventHandling.DomainEventNotification{T}
/// for the adapter that publishes these through MediatR.
/// </summary>
public interface IDomainEvent
{
    DateTimeOffset OccurredOnUtc { get; }
}
