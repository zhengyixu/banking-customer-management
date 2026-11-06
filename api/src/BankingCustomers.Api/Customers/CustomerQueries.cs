using BankingCustomers.Api.Domain;

namespace BankingCustomers.Api.Customers;

public static class CustomerQueries
{
    public const int MaxPageSize = 100;

    public static IQueryable<Customer> ApplyFilters(this IQueryable<Customer> customers, CustomerListQuery query)
    {
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            customers = customers.Where(c =>
                c.FirstName.Contains(term) || c.LastName.Contains(term) ||
                c.Email.Contains(term) || c.CustomerNumber.Contains(term));
        }

        if (query.Status is { } status)
        {
            customers = customers.Where(c => c.Status == status);
        }

        if (query.Segment is { } segment)
        {
            customers = customers.Where(c => c.Segment == segment);
        }

        return customers;
    }

    /// <summary>
    /// Sorts by an allowlisted column, so client input never shapes the query directly.
    /// Id is the tie-breaker: without a unique final key, rows can repeat or vanish across pages.
    /// </summary>
    public static IQueryable<Customer> ApplySort(this IQueryable<Customer> customers, string? sortBy, string? sortDir)
    {
        var descending = string.Equals(sortDir, "desc", StringComparison.OrdinalIgnoreCase);
        var ordered = sortBy?.ToLowerInvariant() switch
        {
            "firstname" => descending ? customers.OrderByDescending(c => c.FirstName) : customers.OrderBy(c => c.FirstName),
            "email" => descending ? customers.OrderByDescending(c => c.Email) : customers.OrderBy(c => c.Email),
            "customernumber" => descending ? customers.OrderByDescending(c => c.CustomerNumber) : customers.OrderBy(c => c.CustomerNumber),
            "status" => descending ? customers.OrderByDescending(c => c.Status) : customers.OrderBy(c => c.Status),
            "createdat" => descending ? customers.OrderByDescending(c => c.CreatedAt) : customers.OrderBy(c => c.CreatedAt),
            _ => descending ? customers.OrderByDescending(c => c.LastName) : customers.OrderBy(c => c.LastName),
        };
        return ordered.ThenBy(c => c.Id);
    }

    public static (int Page, int PageSize) NormalizePaging(int page, int pageSize) =>
        (Math.Max(page, 1), Math.Clamp(pageSize, 1, MaxPageSize));
}
