namespace JobTracker.Modules.Billing.Notifications;

/// <summary>Strategy (GoF) for delivering the "your job is done" customer notification — see Part 3.4(1)'s "email via SendGrid".</summary>
public interface ICustomerNotificationSender
{
    Task SendJobCompletedNotificationAsync(Guid customerId, Guid jobId, CancellationToken cancellationToken = default);
}
