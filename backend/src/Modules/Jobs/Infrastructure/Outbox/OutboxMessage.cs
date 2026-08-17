using System.Text.Json;
using JobTracker.SharedKernel.Messaging;

namespace JobTracker.Modules.Jobs.Infrastructure.Outbox;

/// <summary>
/// Part 3.4/4.1(3) — persisted in the same transaction as the aggregate
/// that raised the originating domain event (see
/// `InsertOutboxMessagesInterceptor`), which is what gives us
/// at-least-once delivery: either both the aggregate's state change and
/// this row commit together, or neither does. A Hangfire job
/// (`OutboxDispatcher`) polls for unprocessed rows and dispatches them.
/// </summary>
public sealed class OutboxMessage
{
    private OutboxMessage()
    {
        Type = string.Empty;
        Content = string.Empty;
    }

    public Guid Id { get; private init; }

    /// <summary>Assembly-qualified type name of the serialized <see cref="IIntegrationEvent"/>, used to deserialize + resolve the right handler.</summary>
    public string Type { get; private init; }

    public string Content { get; private init; }

    public DateTimeOffset OccurredOnUtc { get; private init; }

    public DateTimeOffset? ProcessedOnUtc { get; private set; }

    public string? Error { get; private set; }

    public static OutboxMessage From(IIntegrationEvent integrationEvent)
    {
        var type = integrationEvent.GetType();

        return new OutboxMessage
        {
            Id = integrationEvent.Id,
            Type = type.AssemblyQualifiedName ?? type.FullName ?? type.Name,
            Content = JsonSerializer.Serialize(integrationEvent, type),
            OccurredOnUtc = integrationEvent.OccurredOnUtc,
        };
    }

    public void MarkProcessed() => ProcessedOnUtc = DateTimeOffset.UtcNow;

    public void MarkFailed(string error) => Error = error;
}
