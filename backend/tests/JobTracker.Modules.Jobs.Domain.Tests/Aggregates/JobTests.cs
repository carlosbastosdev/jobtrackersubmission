using FluentAssertions;
using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.Enums;
using JobTracker.Modules.Jobs.Domain.Events;
using JobTracker.Modules.Jobs.Domain.Exceptions;
using JobTracker.Modules.Jobs.Domain.ValueObjects;

namespace JobTracker.Modules.Jobs.Domain.Tests.Aggregates;

/// <summary>Part 5.2(1) — invariant enforcement on the `Job` aggregate.</summary>
public class JobTests
{
    private static Address ValidAddress() => Address.Create("1 Main St", "Austin", "TX", "78701");

    private static Job DraftJob() =>
        Job.Create("Roof repair", "Fix shingles", ValidAddress(), Guid.NewGuid(), Guid.NewGuid());

    [Fact]
    public void Create_without_a_schedule_starts_as_Draft()
    {
        var job = DraftJob();
        job.Status.Should().Be(JobStatus.Draft);
    }

    [Fact]
    public void Create_with_a_future_schedule_and_assignee_starts_as_Scheduled()
    {
        var assigneeId = Guid.NewGuid();
        var job = Job.Create(
            "Roof repair",
            "Fix shingles",
            ValidAddress(),
            Guid.NewGuid(),
            Guid.NewGuid(),
            DateTimeOffset.UtcNow.AddDays(1),
            assigneeId);

        job.Status.Should().Be(JobStatus.Scheduled);
        job.AssigneeId.Should().Be(assigneeId);
    }

    [Fact]
    public void Create_raises_JobCreatedDomainEvent()
    {
        var job = DraftJob();
        job.DomainEvents.Should().ContainSingle().Which.Should().BeOfType<JobCreatedDomainEvent>();
    }

    [Fact]
    public void Schedule_throws_when_the_date_is_in_the_past()
    {
        var job = DraftJob();
        var act = () => job.Schedule(DateTimeOffset.UtcNow.AddDays(-1), Guid.NewGuid());

        act.Should().Throw<InvalidJobOperationException>().WithMessage("*past*");
    }

    [Fact]
    public void Schedule_moves_a_Draft_job_to_Scheduled()
    {
        var job = DraftJob();
        job.Schedule(DateTimeOffset.UtcNow.AddDays(1), Guid.NewGuid());

        job.Status.Should().Be(JobStatus.Scheduled);
    }

    [Fact]
    public void Start_throws_unless_the_job_is_Scheduled()
    {
        var job = DraftJob(); // still Draft
        var act = job.Start;

        act.Should().Throw<InvalidJobOperationException>().WithMessage("*Scheduled*");
    }

    [Fact]
    public void Start_moves_a_Scheduled_job_to_InProgress()
    {
        var job = DraftJob();
        job.Schedule(DateTimeOffset.UtcNow.AddDays(1), Guid.NewGuid());

        job.Start();

        job.Status.Should().Be(JobStatus.InProgress);
        job.StartedAtUtc.Should().NotBeNull();
    }

    [Fact]
    public void Complete_throws_unless_the_job_is_InProgress()
    {
        var job = DraftJob(); // still Draft
        var act = () => job.Complete("https://cdn/sig.png");

        act.Should().Throw<InvalidJobOperationException>().WithMessage("*InProgress*");
    }

    [Fact]
    public void Complete_moves_an_InProgress_job_to_Completed_and_raises_JobCompletedDomainEvent()
    {
        var job = DraftJob();
        job.Schedule(DateTimeOffset.UtcNow.AddDays(1), Guid.NewGuid());
        job.Start();
        job.ClearDomainEvents();

        job.Complete("https://cdn/sig.png");

        job.Status.Should().Be(JobStatus.Completed);
        job.SignatureUrl.Should().Be("https://cdn/sig.png");
        job.CompletedAtUtc.Should().NotBeNull();
        job.DomainEvents.Should().ContainSingle().Which.Should().BeOfType<JobCompletedDomainEvent>();
    }

    [Theory]
    [InlineData(JobStatus.Completed)]
    [InlineData(JobStatus.Cancelled)]
    public void Terminal_jobs_cannot_transition_to_any_other_state(JobStatus terminalStatus)
    {
        var job = DraftJob();
        job.Schedule(DateTimeOffset.UtcNow.AddDays(1), Guid.NewGuid());

        if (terminalStatus == JobStatus.Completed)
        {
            job.Start();
            job.Complete("https://cdn/sig.png");
        }
        else
        {
            job.Cancel("Customer request");
        }

        var scheduleAct = () => job.Schedule(DateTimeOffset.UtcNow.AddDays(2), Guid.NewGuid());
        var cancelAct = () => job.Cancel("too late");

        scheduleAct.Should().Throw<InvalidJobOperationException>();
        cancelAct.Should().Throw<InvalidJobOperationException>();
    }

    [Fact]
    public void Cancel_raises_JobCancelledDomainEvent_with_the_reason()
    {
        var job = DraftJob();
        job.Schedule(DateTimeOffset.UtcNow.AddDays(1), Guid.NewGuid());
        job.ClearDomainEvents();

        job.Cancel("Customer no longer needs the work");

        job.Status.Should().Be(JobStatus.Cancelled);
        job.DomainEvents.Should().ContainSingle()
            .Which.Should().BeOfType<JobCancelledDomainEvent>()
            .Which.Reason.Should().Be("Customer no longer needs the work");
    }

    [Fact]
    public void AddPhoto_throws_unless_the_job_is_InProgress()
    {
        var job = DraftJob();
        var act = () => job.AddPhoto("https://cdn/1.jpg");

        act.Should().Throw<InvalidJobOperationException>();
    }

    [Fact]
    public void AddPhoto_appends_to_Photos_while_InProgress()
    {
        var job = DraftJob();
        job.Schedule(DateTimeOffset.UtcNow.AddDays(1), Guid.NewGuid());
        job.Start();

        job.AddPhoto("https://cdn/1.jpg", "Before");

        job.Photos.Should().ContainSingle().Which.Url.Should().Be("https://cdn/1.jpg");
    }
}
