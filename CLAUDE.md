# banking-customer-management

## Purpose
A full-stack customer management demo for a fictional bank: ASP.NET Core, EF Core, SQL Server,
Angular, Angular Material, Azure. The repository is public, so code quality, commit history and
the README matter as much as features.

## Conventions
- Small, focused commits in Conventional Commits style.
- Ask before anything that costs money on Azure, and before any destructive command.
- Integration tests run on real SQL Server via Testcontainers, not SQLite: SQLite lacks
  `rowversion` and SQL Server's unique-index errors.
- The API enforces every role check; hiding a button in the UI is only a convenience.

## Stack
- .NET 10 (LTS), ASP.NET Core Minimal API, EF Core, SQL Server, JWT auth
- xUnit integration tests on real SQL Server via Testcontainers
- Angular 22, Angular Material, Bootstrap utilities, SCSS, Reactive Forms, RxJS, Signals, Vitest
- Azure: Static Web Apps, App Service, Azure SQL; Terraform (azurerm); GitHub Actions with OIDC

## Layout
- api/src, api/tests: backend and tests
- web: Angular app
- infra/terraform: Azure infrastructure; infra/bootstrap: one-time state and CI identity setup
- .github/workflows: CI/CD
- docs: deployment guide
