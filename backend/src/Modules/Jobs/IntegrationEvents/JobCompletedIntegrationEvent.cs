using JobTracker.SharedKernel.Messaging;

namespace JobTracker.Modules.Jobs.IntegrationEvents;

/// <summary>
/// Part 3.4(1) — the Jobs module's Open Host Service (OHS) contract for
/// "a job was completed". This is the ONLY thing other modules (Billing)
/// are allowed to depend on from Jobs — never `Job`, never
/// `JobTracker.Modules.Jobs.Domain`/`.Application`/`.Infrastructure`
/// directly. That's what keeps the modules loosely coupled inside a single
/// deployable (Bounded Context boundary enforced at the assembly-reference
/// level, checked by `JobTracker.ArchitectureTests`).
///
/// Distinct from `JobCompletedDomainEvent` (Jobs.Domain): the domain event
/// is an in-process notification consumed synchronously within the Jobs
/// module's own transaction (e.g. to update read models); the integration
/// event is what survives that transaction, gets persisted to the outbox,
/// and is dispatched — at-least-once, out of process in spirit — to other
/// modules/services.
/// </summary>
public sealed record JobCompletedIntegrationEvent(
    Guid Id,
    DateTimeOffset OccurredOnUtc,
    Guid JobId,
    Guid OrganizationId,
    Guid CustomerId,
    DateTimeOffset CompletedAtUtc) : IIntegrationEvent;
