using System.Net;
using System.Net.Http.Json;
using BankingCustomers.Api.Auth;

namespace BankingCustomers.Api.Tests;

[Collection(nameof(ApiCollection))]
public class AuthTests(ApiFactory api)
{
    [Fact]
    public async Task Login_with_valid_credentials_returns_token_and_role()
    {
        var response = await api.CreateClient().PostAsJsonAsync(
            "/api/auth/login", new LoginRequest("banker@demo.bank", ApiFactory.Password));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.Equal("Banker", login!.Role);
        Assert.False(string.IsNullOrEmpty(login.AccessToken));
    }

    [Theory]
    [InlineData("banker@demo.bank", "wrong-password")]
    [InlineData("nobody@demo.bank", ApiFactory.Password)]
    public async Task Login_failures_return_401(string email, string password)
    {
        var response = await api.CreateClient().PostAsJsonAsync("/api/auth/login", new LoginRequest(email, password));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Customers_require_authentication()
    {
        var response = await api.CreateClient().GetAsync("/api/customers");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Token_signed_with_another_key_is_rejected()
    {
        var client = api.CreateClient();
        client.DefaultRequestHeaders.Authorization = new("Bearer",
            "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIiwicm9sZSI6IkFkbWluIn0.c2lnbmVkLXdpdGgtdGhlLXdyb25nLWtleQ");

        var response = await client.GetAsync("/api/customers");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
