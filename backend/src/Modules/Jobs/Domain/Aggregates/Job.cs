using JobTracker.Modules.Jobs.Domain.Entities;
using JobTracker.Modules.Jobs.Domain.Enums;
using JobTracker.Modules.Jobs.Domain.Events;
using JobTracker.Modules.Jobs.Domain.Exceptions;
using JobTracker.Modules.Jobs.Domain.ValueObjects;
using JobTracker.SharedKernel.Domain;

namespace JobTracker.Modules.Jobs.Domain.Aggregates;

/// <summary>
/// Part 3.1(1) — Aggregate Root for the Jobs module. Every field that
/// participates in an invariant has a private setter; the only way to
/// mutate a `Job` from outside this assembly is through its methods, each
/// of which enforces the relevant invariant before applying the change —
/// there are no public setters anywhere (this is deliberately NOT an
/// anemic domain model).
/// </summary>
public sealed class Job : AggregateRoot<Guid>
{
    private readonly List<JobPhoto> _photos = [];

    // EF Core materializes rows via this parameterless constructor, then
    // populates properties through their private setters via reflection —
    // no field-access-mode configuration needed (see JobConfiguration).
    private Job()
    {
        Title = string.Empty;
        Description = string.Empty;
        Address = null!;
    }

    private Job(Guid id, string title, string description, Address address, Guid customerId, Guid organizationId)
        : base(id)
    {
        Title = title;
        Description = description;
        Address = address;
        CustomerId = customerId;
        OrganizationId = organizationId;
        Status = JobStatus.Draft;
        CreatedAtUtc = DateTimeOffset.UtcNow;
        UpdatedAtUtc = CreatedAtUtc;
    }

    public string Title { get; private set; }
    public string Description { get; private set; }
    public Address Address { get; private set; }
    public JobStatus Status { get; private set; }
    public DateTimeOffset? ScheduledDate { get; private set; }
    public Guid? AssigneeId { get; private set; }
    public Guid CustomerId { get; private set; }
    public Guid OrganizationId { get; private set; }
    public DateTimeOffset? StartedAtUtc { get; private set; }
    public DateTimeOffset? CompletedAtUtc { get; private set; }
    public string? SignatureUrl { get; private set; }
    public DateTimeOffset CreatedAtUtc { get; private set; }
    public DateTimeOffset UpdatedAtUtc { get; private set; }

    public IReadOnlyCollection<JobPhoto> Photos => _photos.AsReadOnly();

    /// <summary>
    /// Factory (GoF Factory Method / GRASP Creator — `Job` is the expert on
    /// what makes a valid job, so it creates itself rather than being
    /// assembled field-by-field by a handler). If both a schedule and an
    /// assignee are supplied up front, the job is created directly in the
    /// Scheduled state; otherwise it starts as a Draft.
    /// </summary>
    public static Job Create(
        string title,
        string description,
        Address address,
        Guid customerId,
        Guid organizationId,
        DateTimeOffset? scheduledDate = null,
        Guid? assigneeId = null)
    {
        if (string.IsNullOrWhiteSpace(title)) throw new ArgumentException("Title is required.", nameof(title));
        ArgumentNullException.ThrowIfNull(address);

        var job = new Job(Guid.NewGuid(), title.Trim(), description?.Trim() ?? string.Empty, address, customerId, organizationId);

        if (scheduledDate is not null && assigneeId is not null)
        {
            job.Schedule(scheduledDate.Value, assigneeId.Value);
        }

        job.RaiseDomainEvent(new JobCreatedDomainEvent(job.Id, organizationId, assigneeId));
        return job;
    }

    /// <summary>Draft -> Scheduled. Invariant: a job cannot be scheduled in the past.</summary>
    public void Schedule(DateTimeOffset scheduledDate, Guid assigneeId)
    {
        EnsureNotTerminal();
        if (scheduledDate < DateTimeOffset.UtcNow)
        {
            throw new InvalidJobOperationException("A job cannot be scheduled in the past.");
        }

        ScheduledDate = scheduledDate;
        AssigneeId = assigneeId;
        Status = JobStatus.Scheduled;
        Touch();
    }

    /// <summary>Scheduled -> InProgress. Invariant: only Scheduled jobs can move to InProgress.</summary>
    public void Start()
    {
        if (Status != JobStatus.Scheduled)
        {
            throw new InvalidJobOperationException($"Only a Scheduled job can move to InProgress (current status: {Status}).");
        }

        Status = JobStatus.InProgress;
        StartedAtUtc = DateTimeOffset.UtcNow;
        Touch();
    }

    public void AddPhoto(string url, string? caption = null)
    {
        if (Status != JobStatus.InProgress)
        {
            throw new InvalidJobOperationException("Photos can only be captured while a job is InProgress.");
        }

        _photos.Add(JobPhoto.Create(url, caption));
        Touch();
    }

    /// <summary>InProgress -> Completed. Raises `JobCompletedDomainEvent` (invoice + customer notification).</summary>
    public void Complete(string signatureUrl)
    {
        if (Status != JobStatus.InProgress)
        {
            throw new InvalidJobOperationException($"Only an InProgress job can be completed (current status: {Status}).");
        }
        if (string.IsNullOrWhiteSpace(signatureUrl))
        {
            throw new ArgumentException("A signature is required to complete a job.", nameof(signatureUrl));
        }

        Status = JobStatus.Completed;
        CompletedAtUtc = DateTimeOffset.UtcNow;
        SignatureUrl = signatureUrl;
        Touch();

        RaiseDomainEvent(new JobCompletedDomainEvent(Id, OrganizationId, CustomerId, CompletedAtUtc.Value));
    }

    /// <summary>Scheduled/InProgress -> Cancelled. Invariant: Completed/Cancelled jobs are terminal.</summary>
    public void Cancel(string reason)
    {
        EnsureNotTerminal();
        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new ArgumentException("A cancellation reason is required.", nameof(reason));
        }

        Status = JobStatus.Cancelled;
        Touch();

        RaiseDomainEvent(new JobCancelledDomainEvent(Id, OrganizationId, reason));
    }

    private void EnsureNotTerminal()
    {
        if (Status is JobStatus.Completed or JobStatus.Cancelled)
        {
            throw new InvalidJobOperationException($"A job in status {Status} cannot transition to any other state.");
        }
    }

    private void Touch() => UpdatedAtUtc = DateTimeOffset.UtcNow;
}
