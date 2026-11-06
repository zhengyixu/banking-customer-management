namespace BankingCustomers.Api.Domain;

public enum CustomerStatus { Active, Suspended, Closed }

public enum CustomerSegment { Retail, Business, Private }

public class Customer
{
    public int Id { get; set; }
    public required string CustomerNumber { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string Email { get; set; }
    public required string Phone { get; set; }
    public DateOnly DateOfBirth { get; set; }
    public CustomerSegment Segment { get; set; }
    public CustomerStatus Status { get; set; }
    public required string AddressLine { get; set; }
    public required string City { get; set; }
    public required string State { get; set; }
    public required string PostalCode { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // SQL Server rowversion: changes on every update, used for optimistic concurrency.
    public byte[] RowVersion { get; set; } = [];
}
