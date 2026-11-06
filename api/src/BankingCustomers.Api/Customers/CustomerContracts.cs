using System.ComponentModel.DataAnnotations;
using BankingCustomers.Api.Domain;

namespace BankingCustomers.Api.Customers;

public record CustomerListQuery(
    string? Search = null,
    CustomerStatus? Status = null,
    CustomerSegment? Segment = null,
    string? SortBy = null,
    string? SortDir = null,
    int Page = 1,
    int PageSize = 20);

public record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount, int Page, int PageSize);

public record CustomerSummary(
    int Id, string CustomerNumber, string FirstName, string LastName, string Email,
    CustomerSegment Segment, CustomerStatus Status, string City, string State, DateTimeOffset CreatedAt);

public record CustomerDetail(
    int Id, string CustomerNumber, string FirstName, string LastName, string Email, string Phone,
    DateOnly DateOfBirth, CustomerSegment Segment, CustomerStatus Status, string AddressLine,
    string City, string State, string PostalCode, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt,
    string RowVersion);

public record CustomerInput : IValidatableObject
{
    [Required, StringLength(100)] public string FirstName { get; init; } = "";
    [Required, StringLength(100)] public string LastName { get; init; } = "";
    [Required, EmailAddress, StringLength(254)] public string Email { get; init; } = "";
    [Required, RegularExpression(@"^\+?[0-9]{10,15}$")] public string Phone { get; init; } = "";
    public DateOnly DateOfBirth { get; init; }
    public CustomerSegment Segment { get; init; }
    public CustomerStatus Status { get; init; }
    [Required, StringLength(200)] public string AddressLine { get; init; } = "";
    [Required, StringLength(100)] public string City { get; init; } = "";
    [Required, RegularExpression("^[A-Z]{2}$")] public string State { get; init; } = "";
    [Required, RegularExpression(@"^[0-9]{5}(-[0-9]{4})?$")] public string PostalCode { get; init; } = "";

    /// <summary>Base64 rowversion from the last read. Required on update, ignored on create.</summary>
    public string? RowVersion { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        var clock = validationContext.GetService<TimeProvider>() ?? TimeProvider.System;
        var today = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        if (DateOfBirth > today.AddYears(-18))
        {
            yield return new ValidationResult("Customer must be at least 18 years old.", [nameof(DateOfBirth)]);
        }
    }
}
