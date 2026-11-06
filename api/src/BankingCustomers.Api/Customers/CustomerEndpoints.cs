using BankingCustomers.Api.Data;
using BankingCustomers.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace BankingCustomers.Api.Customers;

public static class CustomerEndpoints
{
    public const string CanEditPolicy = "CanEditCustomers";
    public const string CanClosePolicy = "CanCloseCustomers";

    public static void MapCustomerEndpoints(this IEndpointRouteBuilder app)
    {
        var customers = app.MapGroup("/api/customers").RequireAuthorization();
        customers.MapGet("/", List);
        customers.MapGet("/{id:int}", GetById);
        customers.MapPost("/", Create).RequireAuthorization(CanEditPolicy);
        customers.MapPut("/{id:int}", Update).RequireAuthorization(CanEditPolicy);
        customers.MapDelete("/{id:int}", Close).RequireAuthorization(CanClosePolicy);
    }

    private static async Task<Ok<PagedResult<CustomerSummary>>> List(
        [AsParameters] CustomerListQuery query, BankingDbContext db, CancellationToken ct)
    {
        var (page, pageSize) = CustomerQueries.NormalizePaging(query.Page, query.PageSize);
        var filtered = db.Customers.AsNoTracking().ApplyFilters(query);

        var total = await filtered.CountAsync(ct);
        var items = await filtered
            .ApplySort(query.SortBy, query.SortDir)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => new CustomerSummary(
                c.Id, c.CustomerNumber, c.FirstName, c.LastName, c.Email,
                c.Segment, c.Status, c.City, c.State, c.CreatedAt))
            .ToListAsync(ct);

        return TypedResults.Ok(new PagedResult<CustomerSummary>(items, total, page, pageSize));
    }

    private static async Task<Results<Ok<CustomerDetail>, NotFound>> GetById(int id, BankingDbContext db, CancellationToken ct)
    {
        var customer = await db.Customers.AsNoTracking().SingleOrDefaultAsync(c => c.Id == id, ct);
        return customer is null ? TypedResults.NotFound() : TypedResults.Ok(ToDetail(customer));
    }

    private static async Task<Results<Created<CustomerDetail>, ProblemHttpResult>> Create(
        CustomerInput input, BankingDbContext db, TimeProvider clock, CancellationToken ct)
    {
        var now = clock.GetUtcNow();
        var customer = new Customer
        {
            // Temporary unique value: the real number is derived from the generated Id below.
            CustomerNumber = $"TMP-{Guid.NewGuid():N}"[..12],
            FirstName = input.FirstName,
            LastName = input.LastName,
            Email = input.Email,
            Phone = input.Phone,
            AddressLine = input.AddressLine,
            City = input.City,
            State = input.State,
            PostalCode = input.PostalCode,
            CreatedAt = now,
        };
        Apply(customer, input, now);
        db.Customers.Add(customer);

        try
        {
            await db.SaveChangesAsync(ct);
            customer.CustomerNumber = $"CUS-{customer.Id:D6}";
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            return DuplicateEmail();
        }

        return TypedResults.Created($"/api/customers/{customer.Id}", ToDetail(customer));
    }

    private static async Task<Results<Ok<CustomerDetail>, NotFound, ProblemHttpResult>> Update(
        int id, CustomerInput input, BankingDbContext db, TimeProvider clock, CancellationToken ct)
    {
        if (!TryDecodeRowVersion(input.RowVersion, out var rowVersion))
        {
            return TypedResults.Problem("A valid rowVersion is required.", statusCode: StatusCodes.Status400BadRequest);
        }

        var customer = await db.Customers.SingleOrDefaultAsync(c => c.Id == id, ct);
        if (customer is null)
        {
            return TypedResults.NotFound();
        }

        // Compare against the version the client read, not the one just loaded.
        db.Entry(customer).Property(c => c.RowVersion).OriginalValue = rowVersion;
        customer.FirstName = input.FirstName;
        customer.LastName = input.LastName;
        customer.Email = input.Email;
        customer.Phone = input.Phone;
        customer.AddressLine = input.AddressLine;
        customer.City = input.City;
        customer.State = input.State;
        customer.PostalCode = input.PostalCode;
        Apply(customer, input, clock.GetUtcNow());

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            return TypedResults.Problem(
                "This customer was changed by someone else. Reload and try again.",
                statusCode: StatusCodes.Status409Conflict);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            return DuplicateEmail();
        }

        return TypedResults.Ok(ToDetail(customer));
    }

    /// <summary>Banks keep customer records, so "delete" closes the customer instead of removing the row.</summary>
    private static async Task<Results<NoContent, NotFound>> Close(int id, BankingDbContext db, TimeProvider clock, CancellationToken ct)
    {
        var customer = await db.Customers.SingleOrDefaultAsync(c => c.Id == id, ct);
        if (customer is null)
        {
            return TypedResults.NotFound();
        }

        customer.Status = CustomerStatus.Closed;
        customer.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static void Apply(Customer customer, CustomerInput input, DateTimeOffset now)
    {
        customer.DateOfBirth = input.DateOfBirth;
        customer.Segment = input.Segment;
        customer.Status = input.Status;
        customer.UpdatedAt = now;
    }

    private static bool TryDecodeRowVersion(string? value, out byte[] rowVersion)
    {
        rowVersion = [];
        if (string.IsNullOrEmpty(value))
        {
            return false;
        }

        Span<byte> buffer = stackalloc byte[8];
        if (!Convert.TryFromBase64String(value, buffer, out var written) || written != 8)
        {
            return false;
        }

        rowVersion = buffer.ToArray();
        return true;
    }

    // 2601 and 2627 are SQL Server's unique index and unique constraint violations.
    private static bool IsUniqueViolation(DbUpdateException ex) =>
        ex.InnerException is SqlException { Number: 2601 or 2627 };

    private static ProblemHttpResult DuplicateEmail() =>
        TypedResults.Problem("A customer with this email already exists.", statusCode: StatusCodes.Status409Conflict);

    private static CustomerDetail ToDetail(Customer c) => new(
        c.Id, c.CustomerNumber, c.FirstName, c.LastName, c.Email, c.Phone, c.DateOfBirth, c.Segment, c.Status,
        c.AddressLine, c.City, c.State, c.PostalCode, c.CreatedAt, c.UpdatedAt, Convert.ToBase64String(c.RowVersion));
}
