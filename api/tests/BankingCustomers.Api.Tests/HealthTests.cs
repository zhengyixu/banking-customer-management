using System.Net;
using Microsoft.AspNetCore.Hosting;

namespace BankingCustomers.Api.Tests;

[Collection(nameof(ApiCollection))]
public class HealthTests(ApiFactory api)
{
    [Theory]
    [InlineData("/health")]
    [InlineData("/health/ready")]
    public async Task Health_endpoints_are_public_and_healthy(string path)
    {
        var response = await api.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Liveness_check_does_not_need_the_database()
    {
        // Nothing listens on this port, so any database call would fail.
        using var noDatabase = api.WithWebHostBuilder(builder =>
        {
            builder.UseSetting("ConnectionStrings:Default", "Server=127.0.0.1,1;Connect Timeout=1;TrustServerCertificate=True");
            builder.UseSetting("Database:MigrateOnStartup", "false");
        });

        var response = await noDatabase.CreateClient().GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
