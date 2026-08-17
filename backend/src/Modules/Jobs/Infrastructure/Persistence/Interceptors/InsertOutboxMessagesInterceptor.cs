using JobTracker.Modules.Jobs.Domain.Events;
using JobTracker.Modules.Jobs.Infrastructure.Outbox;
using JobTracker.Modules.Jobs.IntegrationEvents;
using JobTracker.SharedKernel.Domain;
using JobTracker.SharedKernel.Messaging;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace JobTracker.Modules.Jobs.Infrastructure.Persistence.Interceptors;

/// <summary>
/// Part 3.3(2)/3.4(1) — runs as part of `SaveChanges`/`SaveChangesAsync`,
/// BEFORE the actual `INSERT`/`UPDATE` statements are sent. It scans every
/// tracked aggregate for domain events that have a corresponding
/// integration event, maps them, and adds an `OutboxMessage` row to the
/// same `DbContext` — so it commits in the exact same transaction as the
/// aggregate's own changes. This is the mechanism that makes the outbox
/// pattern transactionally safe.
/// </summary>
public sealed class InsertOutboxMessagesInterceptor : SaveChangesInterceptor
{
    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        InsertOutboxMessages(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        InsertOutboxMessages(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private static void InsertOutboxMessages(DbContext? context)
    {
        if (context is null) return;

        var domainEvents = context.ChangeTracker
            .Entries<AggregateRoot<Guid>>()
            .Select(entry => entry.Entity)
            .SelectMany(aggregate => aggregate.DomainEvents)
            .ToList();

        if (domainEvents.Count == 0) return;

        var outboxMessages = domainEvents
            .Select(MapToIntegrationEvent)
            .Where(integrationEvent => integrationEvent is not null)
            .Select(integrationEvent => OutboxMessage.From(integrationEvent!));

        context.Set<OutboxMessage>().AddRange(outboxMessages);

        // Note: domain events themselves are cleared by `UnitOfWork` AFTER
        // a successful save (see UnitOfWork.SaveChangesAsync), once they've
        // also been published in-process via MediatR — clearing them here,
        // before the save has actually succeeded, would lose them on a
        // failed transaction.
    }

    /// <summary>
    /// The explicit mapping table from in-module domain events to
    /// cross-module integration events. Only `JobCompletedDomainEvent`
    /// has a public contract today (Billing needs to know); other domain
    /// events (e.g. `JobCreatedDomainEvent`) stay in-process only.
    /// </summary>
    private static IIntegrationEvent? MapToIntegrationEvent(IDomainEvent domainEvent) => domainEvent switch
    {
        JobCompletedDomainEvent e => new JobCompletedIntegrationEvent(
            Guid.NewGuid(),
            e.OccurredOnUtc,
            e.JobId,
            e.OrganizationId,
            e.CustomerId,
            e.CompletedAtUtc),
        _ => null,
    };
}
