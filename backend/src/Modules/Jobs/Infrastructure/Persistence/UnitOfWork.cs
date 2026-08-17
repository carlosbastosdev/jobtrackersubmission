using JobTracker.Modules.Jobs.Application.EventHandling;
using JobTracker.SharedKernel.Domain;
using JobTracker.SharedKernel.Persistence;
using MediatR;

namespace JobTracker.Modules.Jobs.Infrastructure.Persistence;

/// <summary>
/// Part 3.3(2) — persists changes, then (only once the commit actually
/// succeeded) publishes each aggregate's domain events in-process via
/// MediatR. The outbox rows for cross-module integration events were
/// already added to this same transaction by
/// <see cref="Interceptors.InsertOutboxMessagesInterceptor"/> during
/// `SaveChangesAsync` itself — so "persist the aggregate" and "durably
/// record that Billing needs to hear about this" are atomic, while
/// "notify in-process listeners" deliberately happens after, since those
/// listeners (Part 3.4's crew notification) are best-effort and must never
/// run for a change that didn't commit.
/// </summary>
internal sealed class UnitOfWork(JobsDbContext dbContext, IPublisher publisher) : IUnitOfWork
{
    public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var aggregatesWithEvents = dbContext.ChangeTracker
            .Entries<AggregateRoot<Guid>>()
            .Select(entry => entry.Entity)
            .Where(aggregate => aggregate.DomainEvents.Count > 0)
            .ToList();

        var affectedRows = await dbContext.SaveChangesAsync(cancellationToken);

        foreach (var aggregate in aggregatesWithEvents)
        {
            var domainEvents = aggregate.DomainEvents.ToList();
            aggregate.ClearDomainEvents();

            foreach (var domainEvent in domainEvents)
            {
                await PublishDomainEventAsync(domainEvent, cancellationToken);
            }
        }

        return affectedRows;
    }

    private Task PublishDomainEventAsync(IDomainEvent domainEvent, CancellationToken cancellationToken)
    {
        var notificationType = typeof(DomainEventNotification<>).MakeGenericType(domainEvent.GetType());
        var notification = (INotification)Activator.CreateInstance(notificationType, domainEvent)!;
        return publisher.Publish(notification, cancellationToken);
    }
}
