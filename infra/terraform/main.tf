data "azurerm_client_config" "current" {}

data "azurerm_resource_group" "app" {
  name = var.resource_group_name
}

locals {
  location = data.azurerm_resource_group.app.location
  suffix   = random_string.suffix.result
}

resource "random_string" "suffix" {
  length  = 6
  upper   = false
  special = false
}

resource "random_password" "sql_admin" {
  length = 32
}

resource "random_password" "jwt_signing_key" {
  length  = 64
  special = false
}

# Database: the free offer pauses when its monthly allowance runs out, so it can't bill.
resource "azurerm_mssql_server" "main" {
  name                         = "sql-banking-${local.suffix}-${var.compute_location}"
  resource_group_name          = data.azurerm_resource_group.app.name
  location                     = var.compute_location
  version                      = "12.0"
  administrator_login          = "bankingadmin"
  administrator_login_password = random_password.sql_admin.result
  minimum_tls_version          = "1.2"
}

# azurerm doesn't expose the free offer settings, so this one resource uses Azure's API directly.
resource "azapi_resource" "database" {
  type      = "Microsoft.Sql/servers/databases@2023-08-01"
  name      = "BankingCustomers"
  parent_id = azurerm_mssql_server.main.id
  location  = var.compute_location

  body = {
    sku = {
      name     = "GP_S_Gen5_2"
      tier     = "GeneralPurpose"
      family   = "Gen5"
      capacity = 2
    }
    properties = {
      useFreeLimit                     = true
      freeLimitExhaustionBehavior      = "AutoPause"
      autoPauseDelay                   = 60
      minCapacity                      = 0.5
      maxSizeBytes                     = 34359738368
      requestedBackupStorageRedundancy = "Local"
      zoneRedundant                    = false
    }
  }
}

# 0.0.0.0 means "Azure services". A production system would use a private endpoint instead.
resource "azurerm_mssql_firewall_rule" "azure_services" {
  name             = "allow-azure-services"
  server_id        = azurerm_mssql_server.main.id
  start_ip_address = "0.0.0.0"
  end_ip_address   = "0.0.0.0"
}

# Secrets: the API reads these through its managed identity.
resource "azurerm_key_vault" "main" {
  name                       = "kv-banking-${local.suffix}"
  resource_group_name        = data.azurerm_resource_group.app.name
  location                   = local.location
  tenant_id                  = data.azurerm_client_config.current.tenant_id
  sku_name                   = "standard"
  rbac_authorization_enabled = true
  soft_delete_retention_days = 7
}

resource "azurerm_key_vault_secret" "sql_connection" {
  name         = "sql-connection-string"
  key_vault_id = azurerm_key_vault.main.id
  value = join(";", [
    "Server=tcp:${azurerm_mssql_server.main.fully_qualified_domain_name},1433",
    "Database=${azapi_resource.database.name}",
    "User ID=${azurerm_mssql_server.main.administrator_login}",
    "Password=${random_password.sql_admin.result}",
    "Encrypt=True",
    "TrustServerCertificate=False",
    "Connection Timeout=60",
  ])
}

resource "azurerm_key_vault_secret" "jwt_signing_key" {
  name         = "jwt-signing-key"
  key_vault_id = azurerm_key_vault.main.id
  value        = random_password.jwt_signing_key.result
}

resource "azurerm_key_vault_secret" "demo_password" {
  name         = "demo-password"
  key_vault_id = azurerm_key_vault.main.id
  value        = var.demo_password
}

# Front end
resource "azurerm_static_web_app" "web" {
  name                = "swa-banking-${local.suffix}"
  resource_group_name = data.azurerm_resource_group.app.name
  location            = var.static_web_app_location
  sku_tier            = "Free"
  sku_size            = "Free"
}

# API
resource "azurerm_service_plan" "api" {
  name                = "plan-banking-${local.suffix}"
  resource_group_name = data.azurerm_resource_group.app.name
  location            = var.compute_location
  os_type             = "Linux"
  sku_name            = var.app_service_sku
}

resource "azurerm_linux_web_app" "api" {
  name                = "app-banking-${local.suffix}"
  resource_group_name = data.azurerm_resource_group.app.name
  location            = var.compute_location
  service_plan_id     = azurerm_service_plan.api.id
  https_only          = true

  identity {
    type = "SystemAssigned"
  }

  site_config {
    always_on                         = var.app_service_sku != "F1"
    ftps_state                        = "Disabled"
    minimum_tls_version               = "1.2"
    health_check_path                 = "/health"
    health_check_eviction_time_in_min = 5

    application_stack {
      dotnet_version = "10.0"
    }
  }

  app_settings = {
    ASPNETCORE_ENVIRONMENT     = "Production"
    ConnectionStrings__Default = "@Microsoft.KeyVault(VaultName=${azurerm_key_vault.main.name};SecretName=${azurerm_key_vault_secret.sql_connection.name})"
    Jwt__SigningKey            = "@Microsoft.KeyVault(VaultName=${azurerm_key_vault.main.name};SecretName=${azurerm_key_vault_secret.jwt_signing_key.name})"
    Seed__DemoPassword         = "@Microsoft.KeyVault(VaultName=${azurerm_key_vault.main.name};SecretName=${azurerm_key_vault_secret.demo_password.name})"
    Cors__AllowedOrigins__0    = "https://${azurerm_static_web_app.web.default_host_name}"
    Database__MigrateOnStartup = "true"
  }
}

resource "azurerm_role_assignment" "api_reads_secrets" {
  scope                = azurerm_key_vault.main.id
  role_definition_name = "Key Vault Secrets User"
  principal_id         = azurerm_linux_web_app.api.identity[0].principal_id
}
