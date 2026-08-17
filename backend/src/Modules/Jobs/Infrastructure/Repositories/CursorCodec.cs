using System.Globalization;
using System.Text;

namespace JobTracker.Modules.Jobs.Infrastructure.Repositories;

/// <summary>
/// Opaque cursor = base64(`{createdAtUtc:O}|{id}`). Part 4.2 — cursor
/// pagination needs a stable, unique ordering key; `(CreatedAtUtc, Id)`
/// gives us that even when many jobs share the same millisecond.
/// </summary>
internal static class CursorCodec
{
    public static string Encode(DateTimeOffset createdAtUtc, Guid id) =>
        Convert.ToBase64String(Encoding.UTF8.GetBytes($"{createdAtUtc:O}|{id}"));

    public static (DateTimeOffset? CreatedAtUtc, Guid? Id) Decode(string? cursor)
    {
        if (string.IsNullOrWhiteSpace(cursor)) return (null, null);

        try
        {
            var decoded = Encoding.UTF8.GetString(Convert.FromBase64String(cursor));
            var parts = decoded.Split('|', 2);
            if (parts.Length != 2) return (null, null);

            var createdAtUtc = DateTimeOffset.Parse(parts[0], CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind);
            var id = Guid.Parse(parts[1]);
            return (createdAtUtc, id);
        }
        catch (Exception ex) when (ex is FormatException or OverflowException)
        {
            return (null, null);
        }
    }
}
