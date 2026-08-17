using Microsoft.Extensions.Logging;

namespace JobTracker.Modules.Billing.Notifications;

/// <summary>
/// Stand-in for a real SendGrid-backed sender (out of scope: no external
/// email provider credentials for a take-home). Swapping this for
/// `SendGridCustomerNotificationSender` is the only change needed
/// elsewhere — callers depend on <see cref="ICustomerNotificationSender"/>.
/// </summary>
public sealed class LoggingCustomerNotificationSender(ILogger<LoggingCustomerNotificationSender> logger) : ICustomerNotificationSender
{
    public Task SendJobCompletedNotificationAsync(Guid customerId, Guid jobId, CancellationToken cancellationToken = default)
    {
        logger.LogInformation("[Billing] Sending 'job completed' email to customer {CustomerId} for job {JobId}.", customerId, jobId);
        return Task.CompletedTask;
    }
}
