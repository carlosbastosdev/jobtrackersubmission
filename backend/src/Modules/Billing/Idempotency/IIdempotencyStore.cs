namespace JobTracker.Modules.Billing.Idempotency;

/// <summary>
/// Part 3.4(2)/6.2 — tracks which idempotency keys have already been
/// processed. A real deployment backs this with a `billing.processed_events`
/// table (unique constraint on the key); see
/// <see cref="InMemoryIdempotencyStore"/> for why an in-memory
/// implementation is enough for this assessment's scope.
/// </summary>
public interface IIdempotencyStore
{
    Task<bool> HasBeenProcessedAsync(string idempotencyKey, CancellationToken cancellationToken = default);

    Task MarkProcessedAsync(string idempotencyKey, CancellationToken cancellationToken = default);
}
