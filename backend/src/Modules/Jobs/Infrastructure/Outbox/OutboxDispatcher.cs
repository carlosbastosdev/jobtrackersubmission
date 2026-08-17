using System.Text.Json;
using JobTracker.Modules.Jobs.Infrastructure.Persistence;
using JobTracker.SharedKernel.Messaging;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace JobTracker.Modules.Jobs.Infrastructure.Outbox;

/// <summary>
/// Part 3.4(1) — the Hangfire recurring job that polls the outbox and
/// dispatches unprocessed messages to every registered
/// <see cref="IIntegrationEventHandler{TEvent}"/> for that message's
/// concrete type (resolved via reflection since the type is only known at
/// runtime, from the persisted `Type` column). Registered as a recurring
/// job in `Api/Program.cs` via `RecurringJob.AddOrUpdate`.
///
/// At-least-once delivery: a message is only marked processed AFTER every
/// handler completes without throwing. If dispatch fails partway, the
/// message is left unprocessed (and its `Error` recorded) so the next
/// run — Hangfire's own retry/backoff plus this recurring schedule —
/// picks it up again. That's why every handler (e.g.
/// `JobCompletedIntegrationEventHandler` in the Billing module) must be
/// idempotent: it WILL be invoked more than once for the same message
/// under partial-failure scenarios.
/// </summary>
public sealed class OutboxDispatcher(JobsDbContext dbContext, IServiceProvider serviceProvider, ILogger<OutboxDispatcher> logger)
{
    private const int BatchSize = 20;

    public async Task DispatchPendingMessagesAsync(CancellationToken cancellationToken = default)
    {
        var pendingMessages = await dbContext.OutboxMessages
            .Where(m => m.ProcessedOnUtc == null)
            .OrderBy(m => m.OccurredOnUtc)
            .Take(BatchSize)
            .ToListAsync(cancellationToken);

        if (pendingMessages.Count == 0) return;

        foreach (var message in pendingMessages)
        {
            await DispatchAsync(message, cancellationToken);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private async Task DispatchAsync(OutboxMessage message, CancellationToken cancellationToken)
    {
        try
        {
            var eventType = Type.GetType(message.Type)
                ?? throw new InvalidOperationException($"Unknown integration event type '{message.Type}'.");

            var integrationEvent = (IIntegrationEvent?)JsonSerializer.Deserialize(message.Content, eventType)
                ?? throw new InvalidOperationException($"Could not deserialize outbox message {message.Id}.");

            var handlerType = typeof(IIntegrationEventHandler<>).MakeGenericType(eventType);
            var handleMethod = handlerType.GetMethod(nameof(IIntegrationEventHandler<IIntegrationEvent>.HandleAsync))
                ?? throw new InvalidOperationException($"HandleAsync not found on {handlerType}.");

            using var scope = serviceProvider.CreateScope();
            var handlers = scope.ServiceProvider.GetServices(handlerType).ToList();

            if (handlers.Count == 0)
            {
                logger.LogWarning("No handlers registered for integration event {EventType}.", eventType.Name);
            }

            foreach (var handler in handlers)
            {
                var task = (Task?)handleMethod.Invoke(handler, [integrationEvent, cancellationToken]);
                if (task is not null) await task;
            }

            message.MarkProcessed();
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to dispatch outbox message {MessageId} ({MessageType}).", message.Id, message.Type);
            message.MarkFailed(ex.Message);
        }
    }
}
