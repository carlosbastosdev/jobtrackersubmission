using FluentAssertions;
using JobTracker.Modules.Jobs.Domain.ValueObjects;

namespace JobTracker.Modules.Jobs.Domain.Tests.ValueObjects;

/// <summary>Part 5.2(3) — structural equality for the `Address` Value Object.</summary>
public class AddressTests
{
    [Fact]
    public void Two_addresses_with_identical_values_are_equal()
    {
        var a = Address.Create("1 Main St", "Austin", "TX", "78701");
        var b = Address.Create("1 Main St", "Austin", "TX", "78701");

        a.Should().Be(b);
        (a == b).Should().BeTrue();
        a.GetHashCode().Should().Be(b.GetHashCode());
    }

    [Fact]
    public void Addresses_differing_by_a_single_field_are_not_equal()
    {
        var a = Address.Create("1 Main St", "Austin", "TX", "78701");
        var b = Address.Create("2 Main St", "Austin", "TX", "78701");

        a.Should().NotBe(b);
        (a != b).Should().BeTrue();
    }

    [Fact]
    public void Two_distinct_instances_are_equal_even_though_they_are_not_the_same_reference()
    {
        var a = Address.Create("1 Main St", "Austin", "TX", "78701", 30.2672, -97.7431);
        var b = Address.Create("1 Main St", "Austin", "TX", "78701", 30.2672, -97.7431);

        ReferenceEquals(a, b).Should().BeFalse();
        a.Should().Be(b);
    }

    [Theory]
    [InlineData("", "Austin", "TX", "78701")]
    [InlineData("1 Main St", "", "TX", "78701")]
    [InlineData("1 Main St", "Austin", "", "78701")]
    [InlineData("1 Main St", "Austin", "TX", "")]
    public void Create_throws_when_a_required_field_is_blank(string street, string city, string state, string zip)
    {
        var act = () => Address.Create(street, city, state, zip);
        act.Should().Throw<ArgumentException>();
    }

    [Theory]
    [InlineData(91)]
    [InlineData(-91)]
    public void Create_throws_when_latitude_is_out_of_range(double latitude)
    {
        var act = () => Address.Create("1 Main St", "Austin", "TX", "78701", latitude);
        act.Should().Throw<ArgumentOutOfRangeException>();
    }
}
