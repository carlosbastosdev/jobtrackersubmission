using JobTracker.Modules.Billing.Idempotency;
using JobTracker.Modules.Billing.IntegrationEventHandlers;
using JobTracker.Modules.Billing.Notifications;
using JobTracker.Modules.Jobs.IntegrationEvents;
using JobTracker.SharedKernel.Messaging;
using Microsoft.Extensions.DependencyInjection;

namespace JobTracker.Modules.Billing.DependencyInjection;

public static class BillingServiceCollectionExtensions
{
    /// <summary>Composition root entry point for the Billing module.</summary>
    public static IServiceCollection AddBillingModule(this IServiceCollection services)
    {
        services.AddSingleton<IIdempotencyStore, InMemoryIdempotencyStore>();
        services.AddScoped<ICustomerNotificationSender, LoggingCustomerNotificationSender>();
        services.AddScoped<IIntegrationEventHandler<JobCompletedIntegrationEvent>, JobCompletedIntegrationEventHandler>();

        return services;
    }
}
