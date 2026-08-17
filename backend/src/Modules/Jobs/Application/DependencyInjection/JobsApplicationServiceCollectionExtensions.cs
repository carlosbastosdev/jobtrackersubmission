using System.Reflection;
using FluentValidation;
using JobTracker.Modules.Jobs.Application.Common.Behaviors;
using MediatR;
using Microsoft.Extensions.DependencyInjection;

namespace JobTracker.Modules.Jobs.Application.DependencyInjection;

public static class JobsApplicationServiceCollectionExtensions
{
    private static readonly Assembly ApplicationAssembly = typeof(JobsApplicationServiceCollectionExtensions).Assembly;

    /// <summary>Composition root entry point for the Jobs module's Application layer (called once from `Api/Program.cs`).</summary>
    public static IServiceCollection AddJobsApplication(this IServiceCollection services)
    {
        services.AddMediatR(configuration =>
        {
            configuration.RegisterServicesFromAssembly(ApplicationAssembly);
            configuration.AddOpenBehavior(typeof(ValidationBehavior<,>));
        });

        services.AddValidatorsFromAssembly(ApplicationAssembly);

        return services;
    }
}
