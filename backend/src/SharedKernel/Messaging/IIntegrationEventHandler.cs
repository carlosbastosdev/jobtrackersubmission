namespace JobTracker.SharedKernel.Messaging;

/// <summary>
/// Implemented by a consuming module (e.g. Billing) for an integration event
/// published by another module (e.g. Jobs). Deliberately independent of
/// MediatR: the outbox dispatcher resolves `IIntegrationEventHandler&lt;T&gt;`
/// instances from DI directly, so a consuming module needs to reference only
/// the publisher's `IntegrationEvents` contract project — never its
/// Domain/Application/Infrastructure internals (low coupling, GRASP).
/// </summary>
public interface IIntegrationEventHandler<in TEvent>
    where TEvent : IIntegrationEvent
{
    Task HandleAsync(TEvent integrationEvent, CancellationToken cancellationToken);
}
