namespace BankingCustomers.Api.Domain;

public static class Roles
{
    public const string Viewer = "Viewer";
    public const string Banker = "Banker";
    public const string Admin = "Admin";
}

public class AppUser
{
    public int Id { get; set; }
    public required string Email { get; set; }
    public required string DisplayName { get; set; }
    public required string Role { get; set; }
    public string PasswordHash { get; set; } = "";
}
