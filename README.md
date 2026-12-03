# Banking Customer Management

A full-stack customer management app for a fictional bank, built with ASP.NET Core, EF Core,
SQL Server, and Angular, and deployed to Azure with Terraform and GitHub Actions.

All customer data is generated and fictional. The Azure deployment has been taken down to avoid
running costs; [Run locally](#run-locally) runs the full app on your machine, and
[docs/deployment.md](docs/deployment.md) recreates it in Azure.

## Features

- Customer list with server-side search, filtering, sorting, and pagination
- Customer details, creation, and editing with Reactive Forms validation
- Sign-in with Viewer, Banker, and Admin roles, enforced by the API
- Optimistic concurrency: when two people edit a customer, the second save is rejected
  instead of silently overwriting the first
- Soft close: closing a customer keeps the record

| Role | View | Create and edit | Close |
|---|---|---|---|
| Viewer | Yes | No | No |
| Banker | Yes | Yes | No |
| Admin | Yes | Yes | Yes |

## Screenshots

Customer list with search, filters, sorting, and pagination:

![Customer list](docs/images/customer-list.png)

Customer details, as an Admin who can edit and close:

![Customer details](docs/images/customer-detail.png)

Validation messages on the new customer form:

![New customer form with validation errors](docs/images/customer-form-validation.png)

## Architecture

```mermaid
flowchart LR
    Browser --> SWA[Azure Static Web Apps<br/>Angular 22]
    Browser -->|REST + JWT| API[Azure App Service<br/>ASP.NET Core Minimal API, .NET 10]
    API -->|EF Core| SQL[(Azure SQL)]
    API -->|Managed identity| KV[Key Vault]
    GH[GitHub Actions] -->|OIDC + Terraform| Azure[Azure resources]
```

## Run locally

Requires Docker, the .NET 10 SDK, and Node 24.

```bash
docker compose up -d
dotnet run --project api/src/BankingCustomers.Api
cd web && npm ci && npm start
```

Open http://localhost:4200 and choose a demo account. The API creates and seeds its database
on first run.

## Tests

```bash
dotnet test                            # needs Docker
cd web && npx ng test --watch=false
```

API integration tests run the full HTTP pipeline against real SQL Server in a container.
SQLite can't reproduce `rowversion` concurrency or SQL Server's unique-index errors, and those
are the behaviors most worth testing here.

## Design decisions

| Decision | Why |
|---|---|
| `rowversion` concurrency | Prevents lost updates, without locking rows while someone edits. |
| Allowlisted sort columns | Client input never shapes the query directly. |
| `Id` as the final sort key | Without a unique tie-breaker, rows can repeat or vanish across pages. |
| Signals for state, RxJS for async | Signals suit screen state. `debounceTime` and `switchMap` handle typing and cancel stale requests. |
| UI role checks plus API policies | Hiding a button is only a convenience. The API is the real enforcement. |
| Separate `/health` and `/health/ready` | Azure calls `/health` every minute. A liveness check shouldn't fail or add load because of the database. |
| GitHub OIDC | No long-lived cloud credentials are stored in GitHub. |
| Key Vault with managed identity | The API holds no secrets in its configuration. |

## Security

| Phase | Controls | Status |
|---|---|---|
| 0 | GitHub settings: Dependabot alerts and security updates, private vulnerability reporting, secret scanning with push protection, `main` protected from deletion and force-push, CI required on pull requests | **Done** |
| 1 | Actions pinned to commit SHAs, read-only workflow token (`id-token: write` only on the deploy and teardown jobs), Azure deploys through OIDC limited to `main` with no stored credentials, Dependabot version updates (GitHub Actions, NuGet, npm, Terraform), CI fails on vulnerable NuGet packages and on high-severity `npm audit` findings, CodeQL (`security-extended`) for C#, TypeScript and the workflows | **Done** |
| 2 | Dependency review on pull requests, `SECURITY.md`, `CODEOWNERS` | Planned |

To report a vulnerability, use **Report a vulnerability** on the repository's Security tab.

## Known limitations

This is a demo, and a production system would do more:

- Azure SQL allows Azure services through its firewall and uses SQL authentication, where
  production would use a private endpoint and Entra ID authentication.
- Migrations run at startup, which is simple but isn't safe with several instances.
- Users are seeded, with no registration, password reset, or token refresh.
- The JWT is kept in `sessionStorage`, which an XSS flaw could read. A backend-for-frontend with
  HttpOnly cookies would be stronger.
- There's no audit trail, rate limiting, or Application Insights telemetry.

## More

- [Deploying to Azure](docs/deployment.md)
