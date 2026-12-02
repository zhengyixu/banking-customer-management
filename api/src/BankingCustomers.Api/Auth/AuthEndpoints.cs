using System.ComponentModel.DataAnnotations;
using BankingCustomers.Api.Data;
using BankingCustomers.Api.Domain;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace BankingCustomers.Api.Auth;

public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);

public record LoginResponse(string AccessToken, DateTimeOffset ExpiresAt, string Email, string DisplayName, string Role);

public static class AuthEndpoints
{
    private static readonly PasswordHasher<AppUser> Hasher = new();

    // Verified when the email is unknown, so that case takes as long as a wrong password and
    // response times don't reveal which emails have accounts.
    private static readonly AppUser UnknownUser = new() { Email = "", DisplayName = "", Role = "" };
    private static readonly string UnknownUserHash = Hasher.HashPassword(UnknownUser, Guid.NewGuid().ToString());

    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/auth/login", Login).AllowAnonymous();
    }

    private static async Task<Results<Ok<LoginResponse>, UnauthorizedHttpResult>> Login(
        LoginRequest request, BankingDbContext db, TokenService tokens, CancellationToken ct)
    {
        var user = await db.Users.SingleOrDefaultAsync(u => u.Email == request.Email, ct);

        var result = Hasher.VerifyHashedPassword(
            user ?? UnknownUser, user?.PasswordHash ?? UnknownUserHash, request.Password);
        if (user is null || result == PasswordVerificationResult.Failed)
        {
            return TypedResults.Unauthorized();
        }

        var token = tokens.Issue(user);
        return TypedResults.Ok(new LoginResponse(token.AccessToken, token.ExpiresAt, user.Email, user.DisplayName, user.Role));
    }
}
