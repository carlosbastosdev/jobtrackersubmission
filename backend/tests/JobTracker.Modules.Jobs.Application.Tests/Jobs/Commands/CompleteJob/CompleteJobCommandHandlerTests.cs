using FluentAssertions;
using JobTracker.Modules.Jobs.Application.Jobs.Commands.CompleteJob;
using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.Repositories;
using JobTracker.Modules.Jobs.Domain.ValueObjects;
using JobTracker.SharedKernel.Persistence;
using JobTracker.SharedKernel.Results;
using Moq;

namespace JobTracker.Modules.Jobs.Application.Tests.Jobs.Commands.CompleteJob;

public class CompleteJobCommandHandlerTests
{
    private readonly Mock<IJobRepository> _jobRepository = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();
    private readonly CompleteJobCommandHandler _handler;
    private readonly Guid _organizationId = Guid.NewGuid();

    public CompleteJobCommandHandlerTests()
    {
        _handler = new CompleteJobCommandHandler(_jobRepository.Object, _unitOfWork.Object);
    }

    private Job InProgressJob()
    {
        var job = Job.Create(
            "Roof repair",
            "Fix shingles",
            Address.Create("1 Main St", "Austin", "TX", "78701"),
            Guid.NewGuid(),
            _organizationId,
            DateTimeOffset.UtcNow.AddDays(1),
            Guid.NewGuid());
        job.Start();
        job.ClearDomainEvents();
        return job;
    }

    [Fact]
    public async Task Handle_returns_NotFound_when_the_job_does_not_exist()
    {
        _jobRepository
            .Setup(r => r.GetByIdAsync(_organizationId, It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Job?)null);

        var result = await _handler.Handle(new CompleteJobCommand(_organizationId, Guid.NewGuid(), "https://cdn/sig.png"), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.NotFound);
    }

    [Fact]
    public async Task Handle_completes_an_InProgress_job_and_saves()
    {
        var job = InProgressJob();
        _jobRepository
            .Setup(r => r.GetByIdAsync(_organizationId, job.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(job);

        var result = await _handler.Handle(new CompleteJobCommand(_organizationId, job.Id, "https://cdn/sig.png"), CancellationToken.None);

        result.IsSuccess.Should().BeTrue();
        job.Status.ToString().Should().Be("Completed");
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_returns_Conflict_when_the_job_is_not_InProgress()
    {
        var job = Job.Create(
            "Roof repair",
            "Fix shingles",
            Address.Create("1 Main St", "Austin", "TX", "78701"),
            Guid.NewGuid(),
            _organizationId); // still Draft

        _jobRepository
            .Setup(r => r.GetByIdAsync(_organizationId, job.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(job);

        var result = await _handler.Handle(new CompleteJobCommand(_organizationId, job.Id, "https://cdn/sig.png"), CancellationToken.None);

        result.IsFailure.Should().BeTrue();
        result.Error.Type.Should().Be(ErrorType.Conflict);
        _unitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }
}
