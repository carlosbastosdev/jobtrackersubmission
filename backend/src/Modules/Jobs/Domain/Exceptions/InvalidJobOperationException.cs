namespace JobTracker.Modules.Jobs.Domain.Exceptions;

/// <summary>
/// Thrown when a caller attempts to violate a `Job` invariant (illegal state
/// transition, scheduling in the past, etc). Application handlers catch this
/// at the boundary and translate it into a `Result` failure — see
/// `CreateJobCommandHandler`/`CompleteJobCommandHandler` — so invariant
/// violations never leak as unhandled 500s.
/// </summary>
public sealed class InvalidJobOperationException(string message) : Exception(message);
