using System.Net;
using System.Net.Http.Json;
using BankingCustomers.Api.Customers;
using BankingCustomers.Api.Domain;

namespace BankingCustomers.Api.Tests;

[Collection(nameof(ApiCollection))]
public class CustomerApiTests(ApiFactory api)
{
    private static CustomerInput NewInput(string? email = null) => new()
    {
        FirstName = "Test",
        LastName = "Customer",
        Email = email ?? $"{Guid.NewGuid():N}@example.com",
        Phone = "+17325550100",
        DateOfBirth = new DateOnly(1980, 1, 15),
        Segment = CustomerSegment.Retail,
        Status = CustomerStatus.Active,
        AddressLine = "1 Main Street",
        City = "Edison",
        State = "NJ",
        PostalCode = "08817",
    };

    private static async Task<CustomerDetail> CreateAsync(HttpClient client, CustomerInput input)
    {
        var response = await client.PostAsJsonAsync("/api/customers", input, TestJson.Options);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<CustomerDetail>(TestJson.Options))!;
    }

    private static CustomerInput ToInput(CustomerDetail c, string firstName) => NewInput(c.Email) with
    {
        FirstName = firstName,
        RowVersion = c.RowVersion,
    };

    [Fact]
    public async Task List_pages_without_overlap_and_reports_total()
    {
        var client = await api.ClientForAsync("viewer");

        var first = await client.GetFromJsonAsync<PagedResult<CustomerSummary>>(
            "/api/customers?page=1&pageSize=10&sortBy=customerNumber", TestJson.Options);
        var second = await client.GetFromJsonAsync<PagedResult<CustomerSummary>>(
            "/api/customers?page=2&pageSize=10&sortBy=customerNumber", TestJson.Options);

        Assert.Equal(10, first!.Items.Count);
        Assert.True(first.TotalCount >= 40);
        Assert.Empty(first.Items.Select(c => c.Id).Intersect(second!.Items.Select(c => c.Id)));
    }

    [Fact]
    public async Task List_filters_by_status()
    {
        var client = await api.ClientForAsync("viewer");

        var result = await client.GetFromJsonAsync<PagedResult<CustomerSummary>>(
            "/api/customers?status=Suspended&pageSize=100", TestJson.Options);

        Assert.NotEmpty(result!.Items);
        Assert.All(result.Items, c => Assert.Equal(CustomerStatus.Suspended, c.Status));
    }

    [Fact]
    public async Task Viewer_cannot_create()
    {
        var client = await api.ClientForAsync("viewer");

        var response = await client.PostAsJsonAsync("/api/customers", NewInput(), TestJson.Options);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Banker_can_create_and_read_back()
    {
        var client = await api.ClientForAsync("banker");

        var created = await CreateAsync(client, NewInput());
        var fetched = await client.GetFromJsonAsync<CustomerDetail>($"/api/customers/{created.Id}", TestJson.Options);

        Assert.Equal($"CUS-{created.Id:D6}", fetched!.CustomerNumber);
        Assert.Equal(created.Email, fetched.Email);
    }

    [Fact]
    public async Task Invalid_input_returns_400_with_field_errors()
    {
        var client = await api.ClientForAsync("banker");
        var input = NewInput() with { Email = "not-an-email", PostalCode = "ABC" };

        var response = await client.PostAsJsonAsync("/api/customers", input, TestJson.Options);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        Assert.Contains("Email", body, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("PostalCode", body, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Underage_customer_is_rejected()
    {
        var client = await api.ClientForAsync("banker");
        var input = NewInput() with { DateOfBirth = DateOnly.FromDateTime(DateTime.UtcNow.AddYears(-17)) };

        var response = await client.PostAsJsonAsync("/api/customers", input, TestJson.Options);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Duplicate_email_returns_409()
    {
        var client = await api.ClientForAsync("banker");
        var input = NewInput();
        await CreateAsync(client, input);

        var response = await client.PostAsJsonAsync("/api/customers", input, TestJson.Options);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Second_writer_with_stale_rowversion_gets_409_and_first_write_survives()
    {
        var client = await api.ClientForAsync("banker");
        var original = await CreateAsync(client, NewInput());

        var first = await client.PutAsJsonAsync($"/api/customers/{original.Id}", ToInput(original, "First"), TestJson.Options);
        var second = await client.PutAsJsonAsync($"/api/customers/{original.Id}", ToInput(original, "Second"), TestJson.Options);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        var current = await client.GetFromJsonAsync<CustomerDetail>($"/api/customers/{original.Id}", TestJson.Options);
        Assert.Equal("First", current!.FirstName);
    }

    [Fact]
    public async Task Update_without_rowversion_returns_400()
    {
        var client = await api.ClientForAsync("banker");
        var created = await CreateAsync(client, NewInput());

        var response = await client.PutAsJsonAsync(
            $"/api/customers/{created.Id}", ToInput(created, "Changed") with { RowVersion = null }, TestJson.Options);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Only_admin_can_close_and_the_record_is_kept()
    {
        var banker = await api.ClientForAsync("banker");
        var admin = await api.ClientForAsync("admin");
        var created = await CreateAsync(banker, NewInput());

        var denied = await banker.DeleteAsync($"/api/customers/{created.Id}");
        var closed = await admin.DeleteAsync($"/api/customers/{created.Id}");

        Assert.Equal(HttpStatusCode.Forbidden, denied.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, closed.StatusCode);
        var current = await admin.GetFromJsonAsync<CustomerDetail>($"/api/customers/{created.Id}", TestJson.Options);
        Assert.Equal(CustomerStatus.Closed, current!.Status);
    }

    [Fact]
    public async Task Missing_customer_returns_404()
    {
        var client = await api.ClientForAsync("viewer");

        var response = await client.GetAsync("/api/customers/999999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
