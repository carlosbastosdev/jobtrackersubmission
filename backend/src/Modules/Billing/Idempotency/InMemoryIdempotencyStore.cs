using System.Collections.Concurrent;

namespace JobTracker.Modules.Billing.Idempotency;

/// <summary>
/// Process-local implementation, registered as a singleton. This is
/// intentionally the simplest thing that demonstrates the idempotency
/// mechanism correctly (Billing has no aggregate/persistence of its own
/// in this assessment's scope — a full Invoice aggregate + EF Core
/// module would be the natural next step, tracked in README "What I'd
/// improve"). It's still correct within a single running instance,
/// which is all a take-home's Hangfire worker needs.
/// </summary>
public sealed class InMemoryIdempotencyStore : IIdempotencyStore
{
    private readonly ConcurrentDictionary<string, byte> _processedKeys = new();

    public Task<bool> HasBeenProcessedAsync(string idempotencyKey, CancellationToken cancellationToken = default) =>
        Task.FromResult(_processedKeys.ContainsKey(idempotencyKey));

    public Task MarkProcessedAsync(string idempotencyKey, CancellationToken cancellationToken = default)
    {
        _processedKeys.TryAdd(idempotencyKey, 0);
        return Task.CompletedTask;
    }
}
