using JobTracker.SharedKernel.Domain;
using MediatR;

namespace JobTracker.Modules.Jobs.Application.EventHandling;

/// <summary>
/// Adapts a framework-agnostic <see cref="IDomainEvent"/> into a MediatR
/// <see cref="INotification"/> so it can be published in-process. This
/// keeps `Jobs.Domain` free of any MediatR dependency — the Domain layer
/// never knows a mediator exists (Part 3.4: "why domain events WITHIN the
/// module" — see README Part 3.4 write-up for the full comparison against
/// integration events).
/// </summary>
public sealed class DomainEventNotification<TDomainEvent>(TDomainEvent domainEvent) : INotification
    where TDomainEvent : IDomainEvent
{
    public TDomainEvent DomainEvent { get; } = domainEvent;
}
