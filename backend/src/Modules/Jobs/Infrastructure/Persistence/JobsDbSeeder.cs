using JobTracker.Modules.Jobs.Domain.Aggregates;
using JobTracker.Modules.Jobs.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;

namespace JobTracker.Modules.Jobs.Infrastructure.Persistence;

/// <summary>
/// Dev/demo fixture data, applied at startup (see `Api/Program.cs`,
/// Development environment only). Seeds one Scheduled and one InProgress
/// job directly through the aggregate's own methods (`Create`/`Start`) —
/// never by hand-crafting rows — so the seed data is guaranteed to satisfy
/// every domain invariant. The InProgress job exists specifically so the
/// `/jobs` UI has something to run the "Complete" flow against without
/// requiring a dedicated Start-job command (out of this assessment's
/// scoped CQRS surface — see README "Assumptions").
/// </summary>
public static class JobsDbSeeder
{
    public static readonly Guid DemoOrganizationId = Guid.Parse("00000000-0000-0000-0000-0000000000aa");

    private static readonly Guid DemoCustomerId = Guid.Parse("00000000-0000-0000-0000-0000000000bb");
    private static readonly Guid DemoAssigneeId = Guid.Parse("00000000-0000-0000-0000-0000000000cc");

    public static async Task SeedAsync(JobsDbContext dbContext, CancellationToken cancellationToken = default)
    {
        await dbContext.Database.MigrateAsync(cancellationToken);

        if (await dbContext.Jobs.AnyAsync(cancellationToken)) return;

        var scheduled = Job.Create(
            "Replace storm-damaged shingles",
            "North-facing slope lost shingles in last week's storm.",
            Address.Create("742 Evergreen Terrace", "Austin", "TX", "78701"),
            DemoCustomerId,
            DemoOrganizationId,
            DateTimeOffset.UtcNow.AddDays(2),
            DemoAssigneeId);

        var inProgress = Job.Create(
            "Gutter and downspout replacement",
            "Full gutter replacement, front and rear elevations.",
            Address.Create("21 Baker Street", "Austin", "TX", "78702"),
            DemoCustomerId,
            DemoOrganizationId,
            DateTimeOffset.UtcNow.AddDays(-1),
            DemoAssigneeId);
        inProgress.Start();
        inProgress.AddPhoto("https://picsum.photos/seed/jobtracker-1/640/480", "Before");

        dbContext.Jobs.AddRange(scheduled, inProgress);
        await dbContext.SaveChangesAsync(cancellationToken);

        // Fixture data doesn't go through `UnitOfWork`, so nothing clears
        // the events raised by Create/Start — do it explicitly to avoid
        // re-publishing/re-outboxing them if these tracked instances were
        // ever reused within the same scope.
        scheduled.ClearDomainEvents();
        inProgress.ClearDomainEvents();
    }
}
