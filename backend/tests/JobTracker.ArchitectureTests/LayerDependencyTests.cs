using FluentAssertions;
using NetArchTest.Rules;

namespace JobTracker.ArchitectureTests;

/// <summary>Part 3.3(5)/6.2 — Clean Architecture dependency direction and Bounded Context isolation, enforced structurally rather than just by convention.</summary>
public class LayerDependencyTests
{
    private const string DomainNamespace = "JobTracker.Modules.Jobs.Domain";
    private const string ApplicationNamespace = "JobTracker.Modules.Jobs.Application";
    private const string InfrastructureNamespace = "JobTracker.Modules.Jobs.Infrastructure";
    private const string IntegrationEventsNamespace = "JobTracker.Modules.Jobs.IntegrationEvents";
    private const string BillingNamespace = "JobTracker.Modules.Billing";
    private const string ApiNamespace = "JobTracker.Api";

    private static readonly System.Reflection.Assembly DomainAssembly =
        typeof(JobTracker.Modules.Jobs.Domain.Aggregates.Job).Assembly;

    private static readonly System.Reflection.Assembly ApplicationAssembly =
        typeof(JobTracker.Modules.Jobs.Application.Jobs.Commands.CreateJob.CreateJobCommand).Assembly;

    private static readonly System.Reflection.Assembly InfrastructureAssembly =
        typeof(JobTracker.Modules.Jobs.Infrastructure.Persistence.JobsDbContext).Assembly;

    private static readonly System.Reflection.Assembly BillingAssembly =
        typeof(JobTracker.Modules.Billing.DependencyInjection.BillingServiceCollectionExtensions).Assembly;

    [Fact]
    public void Domain_does_not_depend_on_Application()
    {
        var result = Types.InAssembly(DomainAssembly)
            .Should().NotHaveDependencyOn(ApplicationNamespace)
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }

    [Fact]
    public void Domain_does_not_depend_on_Infrastructure()
    {
        var result = Types.InAssembly(DomainAssembly)
            .Should().NotHaveDependencyOn(InfrastructureNamespace)
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }

    [Fact]
    public void Domain_does_not_depend_on_MediatR_or_any_web_framework()
    {
        // The Domain layer must stay framework-agnostic — domain events are
        // published through Application's DomainEventNotification<T>
        // adapter, never by the aggregate raising a MediatR notification
        // directly (see EventHandling/DomainEventNotification.cs).
        var result = Types.InAssembly(DomainAssembly)
            .Should().NotHaveDependencyOnAny("MediatR", "Microsoft.AspNetCore", "Microsoft.EntityFrameworkCore")
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }

    [Fact]
    public void Application_does_not_depend_on_Infrastructure()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .Should().NotHaveDependencyOn(InfrastructureNamespace)
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }

    [Fact]
    public void Application_does_not_depend_on_the_Api_host()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .Should().NotHaveDependencyOn(ApiNamespace)
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }

    [Fact]
    public void Billing_does_not_depend_on_Jobs_Domain_Application_or_Infrastructure()
    {
        // Bounded Context isolation (Part 6.2): Billing may depend on
        // Jobs.IntegrationEvents (the public contract) and SharedKernel
        // only. This is the structural check that backs the "Jobs and
        // Billing communicate without tight coupling" write-up.
        var result = Types.InAssembly(BillingAssembly)
            .Should().NotHaveDependencyOnAny(DomainNamespace, ApplicationNamespace, InfrastructureNamespace)
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }

    [Fact]
    public void Billing_is_allowed_to_depend_on_Jobs_IntegrationEvents()
    {
        var result = Types.InAssembly(BillingAssembly)
            .That().ResideInNamespace(BillingNamespace + ".IntegrationEventHandlers")
            .Should().HaveDependencyOn(IntegrationEventsNamespace)
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }

    [Fact]
    public void Repository_implementations_in_Infrastructure_are_internal()
    {
        var result = Types.InAssembly(InfrastructureAssembly)
            .That().HaveNameEndingWith("Repository")
            .And().AreClasses()
            .Should().NotBePublic()
            .GetResult();

        result.IsSuccessful.Should().BeTrue();
    }
}
