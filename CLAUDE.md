# banking-customer-management

## Purpose
A portfolio project proving hands-on experience with the stack in a Senior Full Stack .NET
role at a bank: ASP.NET Core, EF Core, SQL Server, Angular, Angular Material, Azure.
It will be public, so code quality, commit history and the README matter as much as features.

## How to work with me (important)
This is interview preparation: I must be able to explain and change every part.
- Explain what you are doing and why, briefly, before each significant step.
- Leave meaningful Angular pieces for me to implement (a TODO and a hint), unless I say to finish them.
- Ask before installing system packages, before anything that costs money on Azure,
  and before any destructive command.
- Small, focused commits in conventional commits style.

## Stack
- .NET 10 (LTS), ASP.NET Core Minimal API, EF Core, SQL Server, JWT auth
- xUnit integration tests on real SQL Server via Testcontainers (not SQLite: it lacks rowversion)
- Angular 22, Angular Material, Bootstrap utilities, SCSS, Reactive Forms, RxJS, Signals, Vitest
- Azure: Static Web Apps, App Service, Azure SQL; Terraform (azurerm); GitHub Actions with OIDC

## Layout
- api/src, api/tests: backend and tests
- web: Angular app
- infra/terraform: Azure infrastructure
- .github/workflows: CI/CD
