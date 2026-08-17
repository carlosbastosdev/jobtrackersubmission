using JobTracker.SharedKernel.Domain;

namespace JobTracker.Modules.Jobs.Domain.Entities;

/// <summary>
/// Part 3.1(3) — belongs to the `Job` aggregate. The constructor and
/// factory are `internal`, so only code inside this assembly (in practice,
/// `Job.AddPhoto`) can create one — the outside world can never construct
/// or mutate a `JobPhoto` directly, only read it via `Job.Photos`.
/// </summary>
public sealed class JobPhoto : Entity<Guid>
{
    private JobPhoto(Guid id, string url, DateTimeOffset capturedAt, string? caption)
        : base(id)
    {
        Url = url;
        CapturedAt = capturedAt;
        Caption = caption;
    }

    public string Url { get; }
    public DateTimeOffset CapturedAt { get; }
    public string? Caption { get; }

    internal static JobPhoto Create(string url, string? caption)
    {
        if (string.IsNullOrWhiteSpace(url)) throw new ArgumentException("Photo URL is required.", nameof(url));
        return new JobPhoto(Guid.NewGuid(), url.Trim(), DateTimeOffset.UtcNow, caption);
    }
}
