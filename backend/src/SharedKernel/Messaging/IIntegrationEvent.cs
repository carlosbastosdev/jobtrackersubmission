namespace JobTracker.SharedKernel.Messaging;

/// <summary>
/// Marker for events that cross module (bounded context) boundaries — the
/// Open Host Service contract a module publishes for others to consume.
/// Unlike <see cref="Domain.IDomainEvent"/>, these are serialized into the
/// outbox and dispatched out-of-process-style via Hangfire, so they must be
/// simple, immutable, serializable records.
/// </summary>
public interface IIntegrationEvent
{
    Guid Id { get; }
    DateTimeOffset OccurredOnUtc { get; }
}
