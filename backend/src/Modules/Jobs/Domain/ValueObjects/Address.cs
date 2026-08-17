using JobTracker.SharedKernel.Domain;

namespace JobTracker.Modules.Jobs.Domain.ValueObjects;

/// <summary>
/// Part 3.1(2) — Value Object. Equality is structural (inherited from
/// `ValueObject`), never by reference. Mapped as an EF Core owned type
/// (see `Infrastructure/Persistence/Configurations/JobConfiguration.cs`),
/// which is why the constructor is shaped to match the property names —
/// EF's constructor binding for owned types resolves parameters by name.
/// </summary>
public sealed class Address : ValueObject
{
    private Address(string street, string city, string state, string zipCode, double? latitude, double? longitude)
    {
        Street = street;
        City = city;
        State = state;
        ZipCode = zipCode;
        Latitude = latitude;
        Longitude = longitude;
    }

    public string Street { get; }
    public string City { get; }
    public string State { get; }
    public string ZipCode { get; }
    public double? Latitude { get; }
    public double? Longitude { get; }

    public static Address Create(
        string street,
        string city,
        string state,
        string zipCode,
        double? latitude = null,
        double? longitude = null)
    {
        if (string.IsNullOrWhiteSpace(street)) throw new ArgumentException("Street is required.", nameof(street));
        if (string.IsNullOrWhiteSpace(city)) throw new ArgumentException("City is required.", nameof(city));
        if (string.IsNullOrWhiteSpace(state)) throw new ArgumentException("State is required.", nameof(state));
        if (string.IsNullOrWhiteSpace(zipCode)) throw new ArgumentException("ZIP code is required.", nameof(zipCode));
        if (latitude is < -90 or > 90) throw new ArgumentOutOfRangeException(nameof(latitude), "Latitude must be between -90 and 90.");
        if (longitude is < -180 or > 180) throw new ArgumentOutOfRangeException(nameof(longitude), "Longitude must be between -180 and 180.");

        return new Address(street.Trim(), city.Trim(), state.Trim(), zipCode.Trim(), latitude, longitude);
    }

    protected override IEnumerable<object?> GetEqualityComponents()
    {
        yield return Street;
        yield return City;
        yield return State;
        yield return ZipCode;
        yield return Latitude;
        yield return Longitude;
    }

    public override string ToString() => $"{Street}, {City}, {State} {ZipCode}";
}
