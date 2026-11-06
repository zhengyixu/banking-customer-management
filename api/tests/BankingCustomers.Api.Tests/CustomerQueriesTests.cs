using BankingCustomers.Api.Customers;
using BankingCustomers.Api.Domain;

namespace BankingCustomers.Api.Tests;

public class CustomerQueriesTests
{
    private static Customer Make(int id, string last, CustomerStatus status = CustomerStatus.Active) => new()
    {
        Id = id,
        CustomerNumber = $"CUS-{id:D6}",
        FirstName = "Avery",
        LastName = last,
        Email = $"{id}@example.com",
        Phone = "+17325550100",
        AddressLine = "1 Main",
        City = "Edison",
        State = "NJ",
        PostalCode = "08817",
        Status = status,
    };

    private static readonly IQueryable<Customer> Customers = new[]
    {
        Make(3, "Kim"), Make(1, "Patel", CustomerStatus.Closed), Make(2, "Kim"),
    }.AsQueryable();

    [Fact]
    public void Search_matches_last_name() =>
        Assert.Equal(2, Customers.ApplyFilters(new CustomerListQuery(Search: " Kim ")).Count());

    [Fact]
    public void Status_filter_applies() =>
        Assert.Equal(1, Customers.ApplyFilters(new CustomerListQuery(Status: CustomerStatus.Closed)).Single().Id);

    [Fact]
    public void Equal_sort_values_fall_back_to_id_for_stable_paging() =>
        Assert.Equal([2, 3, 1], Customers.ApplySort("lastName", "asc").Select(c => c.Id));

    [Fact]
    public void Descending_sort_keeps_id_tie_breaker_ascending() =>
        Assert.Equal([1, 2, 3], Customers.ApplySort("lastName", "desc").Select(c => c.Id));

    [Fact]
    public void Unknown_sort_column_uses_default_instead_of_failing() =>
        Assert.Equal([2, 3, 1], Customers.ApplySort("PasswordHash; DROP TABLE", null).Select(c => c.Id));

    [Theory]
    [InlineData(0, 20, 1, 20)]
    [InlineData(-5, 0, 1, 1)]
    [InlineData(3, 5000, 3, CustomerQueries.MaxPageSize)]
    public void Paging_is_clamped(int page, int size, int expectedPage, int expectedSize) =>
        Assert.Equal((expectedPage, expectedSize), CustomerQueries.NormalizePaging(page, size));
}
