using System.IdentityModel.Tokens.Jwt;
using BankingCustomers.Api.Auth;
using BankingCustomers.Api.Domain;
using Microsoft.Extensions.Options;

namespace BankingCustomers.Api.Tests;

public class TokenServiceTests
{
    private sealed class FixedClock(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    [Fact]
    public void Token_carries_role_and_expires_after_configured_lifetime()
    {
        var now = new DateTimeOffset(2026, 11, 5, 12, 0, 0, TimeSpan.Zero);
        var options = Options.Create(new JwtOptions
        {
            Issuer = "issuer",
            Audience = "audience",
            SigningKey = new string('k', 32),
            LifetimeMinutes = 30,
        });
        var user = new AppUser { Id = 7, Email = "a@demo.bank", DisplayName = "A", Role = Roles.Banker };

        var issued = new TokenService(options, new FixedClock(now)).Issue(user);

        var token = new JwtSecurityTokenHandler().ReadJwtToken(issued.AccessToken);
        Assert.Equal(now.AddMinutes(30), issued.ExpiresAt);
        Assert.Equal("Banker", token.Claims.Single(c => c.Type == "role").Value);
        Assert.Equal("7", token.Subject);
    }
}
