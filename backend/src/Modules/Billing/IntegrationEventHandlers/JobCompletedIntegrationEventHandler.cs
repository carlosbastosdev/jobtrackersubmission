using JobTracker.Modules.Billing.Idempotency;
using JobTracker.Modules.Billing.Notifications;
using JobTracker.Modules.Jobs.IntegrationEvents;
using JobTracker.SharedKernel.Messaging;
using Microsoft.Extensions.Logging;

namespace JobTracker.Modules.Billing.IntegrationEventHandlers;

/// <summary>
/// Part 3.4(1)/6.2 — Billing's reaction to Jobs' public
/// <see cref="JobCompletedIntegrationEvent"/> contract: generate an
/// invoice and notify the customer. This class is the ONLY place in
/// Billing that knows Jobs exists at all, and even then only through the
/// `IntegrationEvents` contract project — never `Jobs.Domain` (Open Host
/// Service / Bounded Context, Part 6.2).
/// </summary>
internal sealed class JobCompletedIntegrationEventHandler(
    IIdempotencyStore idempotencyStore,
    ICustomerNotificationSender notificationSender,
    ILogger<JobCompletedIntegrationEventHandler> logger) : IIntegrationEventHandler<JobCompletedIntegrationEvent>
{
    public async Task HandleAsync(JobCompletedIntegrationEvent integrationEvent, CancellationToken cancellationToken)
    {
        // Part 3.4(2) — idempotency key based on JobId + CompletedAt, per
        // spec. The outbox guarantees AT-LEAST-once delivery (Part 3.4.2),
        // so this redelivery-safe check is what turns "at least once" into
        // "effectively exactly once" from the customer's point of view: a
        // redelivered message computes the identical key and is skipped.
        var idempotencyKey = $"invoice:{integrationEvent.JobId}:{integrationEvent.CompletedAtUtc:O}";

        if (await idempotencyStore.HasBeenProcessedAsync(idempotencyKey, cancellationToken))
        {
            logger.LogInformation(
                "Skipping already-processed JobCompleted event for job {JobId} (idempotency key {Key}).",
                integrationEvent.JobId,
                idempotencyKey);
            return;
        }

        // Invoice generation itself (a Billing-owned aggregate/repository)
        // is out of scope for this assessment's Jobs-module focus — see
        // README "What I'd improve given more time" for the natural next
        // step (an `Invoice` aggregate + `GenerateInvoiceCommand`).
        logger.LogInformation(
            "Generating invoice for job {JobId}, customer {CustomerId}, completed at {CompletedAtUtc}.",
            integrationEvent.JobId,
            integrationEvent.CustomerId,
            integrationEvent.CompletedAtUtc);

        await notificationSender.SendJobCompletedNotificationAsync(integrationEvent.CustomerId, integrationEvent.JobId, cancellationToken);

        await idempotencyStore.MarkProcessedAsync(idempotencyKey, cancellationToken);
    }
}
