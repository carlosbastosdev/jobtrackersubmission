using JobTracker.Modules.Jobs.Domain.Events;
using MediatR;
using Microsoft.Extensions.Logging;

namespace JobTracker.Modules.Jobs.Application.EventHandling;

/// <summary>
/// In-process reaction to <see cref="JobCreatedDomainEvent"/> — notifies the
/// assigned crew. This stays a domain-event handler (not an integration
/// event) because it's a same-module, best-effort side effect: if it fails,
/// there's nothing to compensate and no other module needs to know.
/// </summary>
internal sealed class JobCreatedDomainEventHandler(ILogger<JobCreatedDomainEventHandler> logger)
    : INotificationHandler<DomainEventNotification<JobCreatedDomainEvent>>
{
    public Task Handle(DomainEventNotification<JobCreatedDomainEvent> notification, CancellationToken cancellationToken)
    {
        var domainEvent = notification.DomainEvent;

        if (domainEvent.AssigneeId is not null)
        {
            logger.LogInformation(
                "Notifying crew {AssigneeId} about new job {JobId}.",
                domainEvent.AssigneeId,
                domainEvent.JobId);
        }

        return Task.CompletedTask;
    }
}
