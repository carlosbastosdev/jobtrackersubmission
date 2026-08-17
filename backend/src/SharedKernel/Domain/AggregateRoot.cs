namespace JobTracker.SharedKernel.Domain;

/// <summary>
/// Base class for aggregate roots — the only entities a repository may load
/// or persist directly (GRASP Controller: the aggregate root is the single
/// entry point coordinating changes to everything inside its boundary, e.g.
/// <c>Job</c> is the only way to add a <c>JobPhoto</c>).
/// </summary>
public abstract class AggregateRoot<TId> : Entity<TId>
    where TId : notnull
{
    private readonly List<IDomainEvent> _domainEvents = [];

    protected AggregateRoot()
    {
    }

    protected AggregateRoot(TId id)
        : base(id)
    {
    }

    public IReadOnlyCollection<IDomainEvent> DomainEvents => _domainEvents.AsReadOnly();

    protected void RaiseDomainEvent(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);

    public void ClearDomainEvents() => _domainEvents.Clear();
}
