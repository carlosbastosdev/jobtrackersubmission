namespace JobTracker.SharedKernel.Persistence;

/// <summary>
/// Persists all changes tracked by a module's DbContext in a single
/// transaction. Implementations (Part 3.3) also dispatch domain events via
/// the outbox from inside `SaveChangesAsync`, so "persist" and "raise
/// events" happen atomically.
/// </summary>
public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
