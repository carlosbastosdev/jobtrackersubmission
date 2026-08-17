using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.Modules.Jobs.Infrastructure.Outbox;
using JobTracker.Modules.Jobs.Infrastructure.Persistence;
using JobTracker.Modules.Jobs.Infrastructure.Persistence.Interceptors;
using JobTracker.Modules.Jobs.Infrastructure.Repositories;
using JobTracker.SharedKernel.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace JobTracker.Modules.Jobs.Infrastructure.DependencyInjection;

public static class JobsInfrastructureServiceCollectionExtensions
{
    /// <summary>Composition root entry point for the Jobs module's Infrastructure layer.</summary>
    public static IServiceCollection AddJobsInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton<InsertOutboxMessagesInterceptor>();

        services.AddDbContext<JobsDbContext>((provider, options) =>
        {
            var connectionString = configuration.GetConnectionString("JobTracker")
                ?? throw new InvalidOperationException("Missing 'ConnectionStrings:JobTracker'.");

            options
                .UseNpgsql(connectionString, npgsql => npgsql.MigrationsHistoryTable("__ef_migrations_history", JobsDbContext.Schema))
                .UseSnakeCaseNamingConvention()
                .AddInterceptors(provider.GetRequiredService<InsertOutboxMessagesInterceptor>());
        });

        services.AddScoped<IJobRepository, JobRepository>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<OutboxDispatcher>();

        return services;
    }
}
