using FluentAssertions;
using JobTracker.Modules.Jobs.Application.Jobs.Commands.CreateJob;
using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.Events;
using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.SharedKernel.Persistence;
using JobTracker.SharedKernel.Results;
using Moq;

namespace JobTracker.Modules.Jobs.Application.Tests.Jobs.Commands.CreateJob;

/// <summary>Part 5.2(2) — mocked repository, verifies the domain event was raised on the persisted aggregate.</summary>
public class CreateJobCommandHandlerTests
{
    private readonly Mock<IJobRepository> _jobRepository = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly CreateJobCommandHandler _handler;

    public CreateJobCommandHandlerTests()
    {
        _handler = new CreateJobCommandHandler(_jobRepository.Object, _unitOfWork.Object);
    }

    private static CreateJobCommand ValidCommand() => new(
        Guid.NewGuid(),
        "Roof repair",
        "Fix shingles",
        "1 Main St",
        "Austin",
        "TX",
        "78701",
        Guid.NewGuid(),
        null,
        null);

    [Fact]
    public async Task Handle_persists_the_job_and_returns_its_id()
    {
        var result = await _handler.Handle(ValidCommand(), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        result.Value.Should().NotBeEmpty();
        _jobRepository.Verify(r => r.AddAsync(It.IsAny<Job>(), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_raises_JobCreatedDomainEvent_on_the_persisted_aggregate()
    {
        Job? capturedJob = null;
        _jobRepository
            .Setup(r => r.AddAsync(It.IsAny<Job>(), It.IsAny<CancellationToken>()))
            .Callback<Job, CancellationToken>((job, _) => capturedJob = job)
            .Returns(Task.CompletedTask);

        await _handler.Handle(ValidCommand(), CancellationToken.None);

        capturedJob.Should().NotBeNull();
        capturedJob!.DomainEvents.Should().ContainSingle().Which.Should().BeOfType<JobCreatedDomainEvent>();
    }

    [Fact]
    public async Task Handle_returns_a_validation_failure_for_an_invalid_address_without_touching_the_repository()
    {
        var command = ValidCommand() with { Street = "" };

        var result = await _handler.Handle(command, CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Validation);
        _jobRepository.Verify(r => r.AddAsync(It.IsAny<Job>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Handle_returns_a_conflict_failure_when_a_scheduled_date_in_the_past_slips_past_validation()
    {
        // The FluentValidation pipeline behavior would normally reject this
        // before the handler runs; this test exercises the handler's own
        // defense-in-depth catch of the domain's InvalidJobOperationException.
        var command = ValidCommand() with { ScheduledDate = DateTimeOffset.UtcNow.AddDays(-1), AssigneeId = Guid.NewGuid() };

        var result = await _handler.Handle(command, CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
    }
}
