using BankingCustomers.Api.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace BankingCustomers.Api.Data;

/// <summary>Creates demo users and fictional customers. Deterministic, and safe to run repeatedly.</summary>
public static class DbSeeder
{
    private static readonly string[] FirstNames =
        ["Avery", "Jordan", "Riley", "Morgan", "Casey", "Quinn", "Taylor", "Rowan", "Skyler", "Emerson", "Dakota", "Reese"];

    private static readonly string[] LastNames =
        ["Carter", "Nguyen", "Patel", "Garcia", "Kim", "Okafor", "Rossi", "Cohen", "Silva", "Novak", "Haddad", "Larsen"];

    private static readonly (string City, string State, string Zip)[] Places =
        [("Edison", "NJ", "08817"), ("Princeton", "NJ", "08540"), ("Trenton", "NJ", "08608"), ("New Brunswick", "NJ", "08901")];

    public static async Task SeedAsync(BankingDbContext db, string demoPassword, int customerCount, TimeProvider clock)
    {
        if (!await db.Users.AnyAsync())
        {
            var hasher = new PasswordHasher<AppUser>();
            AppUser[] users =
            [
                new() { Email = "viewer@demo.bank", DisplayName = "Demo Viewer", Role = Roles.Viewer },
                new() { Email = "banker@demo.bank", DisplayName = "Demo Banker", Role = Roles.Banker },
                new() { Email = "admin@demo.bank", DisplayName = "Demo Admin", Role = Roles.Admin },
            ];
            foreach (var user in users)
            {
                user.PasswordHash = hasher.HashPassword(user, demoPassword);
            }
            db.Users.AddRange(users);
        }

        if (!await db.Customers.AnyAsync())
        {
            var now = clock.GetUtcNow();
            var random = new Random(20261105);
            for (var i = 1; i <= customerCount; i++)
            {
                var first = FirstNames[random.Next(FirstNames.Length)];
                var last = LastNames[random.Next(LastNames.Length)];
                var place = Places[random.Next(Places.Length)];
                db.Customers.Add(new Customer
                {
                    CustomerNumber = $"CUS-{i:D6}",
                    FirstName = first,
                    LastName = last,
                    // example.com is reserved, so these can never reach a real inbox.
                    Email = $"{first}.{last}.{i}@example.com".ToLowerInvariant(),
                    Phone = $"+1732555{random.Next(0, 10000):D4}",
                    DateOfBirth = new DateOnly(random.Next(1945, 2005), random.Next(1, 13), random.Next(1, 29)),
                    Segment = (CustomerSegment)(i % 7 == 0 ? 2 : i % 3 == 0 ? 1 : 0),
                    Status = i % 11 == 0 ? CustomerStatus.Suspended : i % 17 == 0 ? CustomerStatus.Closed : CustomerStatus.Active,
                    AddressLine = $"{random.Next(1, 999)} Main Street",
                    City = place.City,
                    State = place.State,
                    PostalCode = place.Zip,
                    CreatedAt = now,
                    UpdatedAt = now,
                });
            }
        }

        await db.SaveChangesAsync();
    }
}
