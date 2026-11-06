using BankingCustomers.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace BankingCustomers.Api.Data;

public class BankingDbContext(DbContextOptions<BankingDbContext> options) : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<AppUser> Users => Set<AppUser>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Customer>(customer =>
        {
            customer.Property(c => c.CustomerNumber).HasMaxLength(12);
            customer.Property(c => c.FirstName).HasMaxLength(100);
            customer.Property(c => c.LastName).HasMaxLength(100);
            customer.Property(c => c.Email).HasMaxLength(254);
            customer.Property(c => c.Phone).HasMaxLength(20);
            customer.Property(c => c.AddressLine).HasMaxLength(200);
            customer.Property(c => c.City).HasMaxLength(100);
            customer.Property(c => c.State).HasMaxLength(2).IsFixedLength();
            customer.Property(c => c.PostalCode).HasMaxLength(10);
            customer.Property(c => c.Segment).HasConversion<string>().HasMaxLength(20);
            customer.Property(c => c.Status).HasConversion<string>().HasMaxLength(20);
            customer.Property(c => c.RowVersion).IsRowVersion();

            customer.HasIndex(c => c.CustomerNumber).IsUnique();
            customer.HasIndex(c => c.Email).IsUnique();
            customer.HasIndex(c => new { c.LastName, c.FirstName });
            customer.HasIndex(c => c.Status);
        });

        modelBuilder.Entity<AppUser>(user =>
        {
            user.Property(u => u.Email).HasMaxLength(254);
            user.Property(u => u.DisplayName).HasMaxLength(100);
            user.Property(u => u.Role).HasMaxLength(20);
            user.HasIndex(u => u.Email).IsUnique();
        });
    }
}
