# Deploying to Azure

Deployment has two stages. You run a small bootstrap once, and then every push to `main`
goes through GitHub Actions. The pipeline stores no Azure credentials: it signs in with a
short-lived GitHub OIDC token.

## 1. Bootstrap (once, with your own login)

Creates remote state storage, the application resource group, and a CI identity whose
access is limited to those resources.

```bash
az login
terraform -chdir=infra/bootstrap init
terraform -chdir=infra/bootstrap apply
terraform -chdir=infra/bootstrap output github_variables
```

The bootstrap state is local, so keep `infra/bootstrap/terraform.tfstate` safe.

The CI identity can't register resource providers, so register them once yourself:

```bash
for ns in Microsoft.Web Microsoft.Sql Microsoft.KeyVault Microsoft.Storage; do az provider register -n "$ns"; done
```

## 2. Connect GitHub

Set each value from the output above, plus the demo password shown on the login page.
It must not contain `|`, `&`, or `'`, because the deploy writes it into the front end's
configuration with `sed`, inside a quoted string.

```bash
gh variable set AZURE_CLIENT_ID --body "..."
gh variable set AZURE_TENANT_ID --body "..."
gh variable set AZURE_SUBSCRIPTION_ID --body "..."
gh variable set TF_STATE_ACCOUNT --body "..."
gh variable set DEMO_PASSWORD --body "..."
```

Optional: `gh variable set APP_SERVICE_SKU --body F1` uses the free plan, which has a daily CPU limit.

Trial subscriptions can only create some resources in some regions. `compute_location` in
`infra/terraform/variables.tf` is set to a region that allows both Azure SQL and App Service
on this subscription, so check it if you deploy to a different one.

## 3. Deploy

Push to `main`, or run `gh workflow run deploy.yml`. The job applies Terraform, deploys the API
and web app, and then checks `/health/ready`, which includes the database. The URL appears in
the workflow run's summary.

## Cost

List prices in West US 3, before tax. Check current prices before relying on them.

| Resource | Tier | Monthly cost |
|---|---|---|
| App Service | B1 Linux | About $12.40 |
| Azure SQL | Basic | About $4.90 |
| Static Web Apps | Free | $0 |
| Key Vault, state storage | Standard | A few cents |

## Shutting down

Stopping the App Service app doesn't stop billing, because the plan is what's charged. Azure SQL
Basic can't be stopped at all. To stop paying, delete the resources:

```bash
gh workflow run teardown.yml -f confirm=destroy
```

This removes the app, database, and front end, and leaves the small bootstrap layer in place.
All data is deleted. Run `gh workflow run deploy.yml` to rebuild, and the app reseeds itself.
The Static Web Apps address changes on every rebuild, so an old link will stop working.

To remove everything for good, including the bootstrap layer:

```bash
az group delete -n rg-banking-demo --yes
az group delete -n rg-banking-tfstate --yes
az ad app delete --id "<AZURE_CLIENT_ID>"
```
