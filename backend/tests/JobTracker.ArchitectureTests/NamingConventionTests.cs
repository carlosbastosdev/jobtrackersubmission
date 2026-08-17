using FluentAssertions;
using JobTracker.Modules.Jobs.Application.Jobs.Commands.CreateJob;
using NetArchTest.Rules;

namespace JobTracker.ArchitectureTests;

/// <summary>Part 3.2(4) — the naming conventions the assessment spec mandates for CQRS types.</summary>
public class NamingConventionTests
{
    private static readonly System.Reflection.Assembly ApplicationAssembly = typeof(CreateJobCommand).Assembly;

    [Fact]
    public void Commands_are_sealed_and_end_with_Command()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .That().ImplementInterface(typeof(MediatR.IRequest<>))
            .And().DoNotHaveNameEndingWith("Query")
            .Should().HaveNameEndingWith("Command")
            .And().BeSealed()
            .GetResult();

        result.IsSuccessful.Should().BeTrue(FailureMessage(result));
    }

    [Fact]
    public void CommandHandlers_are_internal_sealed_and_end_with_CommandHandler()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .That().ImplementInterface(typeof(MediatR.IRequestHandler<,>))
            .And().HaveNameEndingWith("CommandHandler")
            .Should().BeSealed()
            .And().NotBePublic()
            .GetResult();

        result.IsSuccessful.Should().BeTrue(FailureMessage(result));
    }

    [Fact]
    public void Queries_are_sealed_and_end_with_Query()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .That().ImplementInterface(typeof(MediatR.IRequest<>))
            .And().HaveNameEndingWith("Query")
            .Should().BeSealed()
            .GetResult();

        result.IsSuccessful.Should().BeTrue(FailureMessage(result));
    }

    [Fact]
    public void QueryHandlers_are_internal_sealed_and_end_with_QueryHandler()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .That().ImplementInterface(typeof(MediatR.IRequestHandler<,>))
            .And().HaveNameEndingWith("QueryHandler")
            .Should().BeSealed()
            .And().NotBePublic()
            .GetResult();

        result.IsSuccessful.Should().BeTrue(FailureMessage(result));
    }

    [Fact]
    public void Validators_are_internal_sealed_and_end_with_Validator()
    {
        var result = Types.InAssembly(ApplicationAssembly)
            .That().Inherit(typeof(FluentValidation.AbstractValidator<>))
            .Should().HaveNameEndingWith("Validator")
            .And().BeSealed()
            .And().NotBePublic()
            .GetResult();

        result.IsSuccessful.Should().BeTrue(FailureMessage(result));
    }

    private static string FailureMessage(TestResult result) =>
        result.FailingTypes is null
            ? "Rule failed."
            : $"Rule failed for: {string.Join(", ", result.FailingTypes.Select(t => t.FullName))}";
}
