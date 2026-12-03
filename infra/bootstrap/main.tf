# Run once, with your own Azure login. Creates what the pipeline needs before it can run:
# remote state storage, the application resource group, and a CI identity limited to them.
terraform {
  required_version = ">= 1.9"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.15"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 3.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.0"
    }
  }
}

provider "azurerm" {
  features {}
  storage_use_azuread = true
}

variable "location" {
  type    = string
  default = "eastus2"
}

variable "github_oidc_subject" {
  description = "Must match the subject GitHub issues, which includes the owner and repository IDs."
  type        = string
  default     = "repo:zhengyixu@14861325/banking-customer-management@1447660595:ref:refs/heads/main"
}

resource "random_string" "suffix" {
  length  = 6
  upper   = false
  special = false
}

resource "azurerm_resource_group" "state" {
  name     = "rg-banking-tfstate"
  location = var.location
}

resource "azurerm_resource_group" "app" {
  name     = "rg-banking-demo"
  location = var.location
}

resource "azurerm_storage_account" "state" {
  name                            = "stbankingtf${random_string.suffix.result}"
  resource_group_name             = azurerm_resource_group.state.name
  location                        = azurerm_resource_group.state.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  min_tls_version                 = "TLS1_2"
  allow_nested_items_to_be_public = false
  shared_access_key_enabled       = false
}

resource "azurerm_storage_container" "state" {
  name               = "tfstate"
  storage_account_id = azurerm_storage_account.state.id
}

resource "azuread_application" "ci" {
  display_name = "banking-customer-management-ci"
}

resource "azuread_service_principal" "ci" {
  client_id = azuread_application.ci.client_id
}

# Trusts tokens GitHub issues for this repository's main branch and nothing else.
resource "azuread_application_federated_identity_credential" "main" {
  application_id = azuread_application.ci.id
  display_name   = "github-main"
  audiences      = ["api://AzureADTokenExchange"]
  issuer         = "https://token.actions.githubusercontent.com"
  subject        = var.github_oidc_subject
}

locals {
  app_roles = toset([
    "Contributor",
    "Key Vault Secrets Officer",
    "Role Based Access Control Administrator",
  ])
}

resource "azurerm_role_assignment" "ci_app" {
  for_each             = local.app_roles
  scope                = azurerm_resource_group.app.id
  role_definition_name = each.value
  principal_id         = azuread_service_principal.ci.object_id
}

resource "azurerm_role_assignment" "ci_state" {
  scope                = azurerm_storage_account.state.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azuread_service_principal.ci.object_id
}

data "azurerm_client_config" "current" {}

# You need this too, because shared keys are disabled on the state account.
resource "azurerm_role_assignment" "you_state" {
  scope                = azurerm_storage_account.state.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = data.azurerm_client_config.current.object_id
}

output "github_variables" {
  description = "Repository variables for the deploy workflow."
  value = {
    AZURE_CLIENT_ID       = azuread_application.ci.client_id
    AZURE_TENANT_ID       = data.azurerm_client_config.current.tenant_id
    AZURE_SUBSCRIPTION_ID = data.azurerm_client_config.current.subscription_id
    TF_STATE_ACCOUNT      = azurerm_storage_account.state.name
  }
}
