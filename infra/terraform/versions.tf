terraform {
  required_version = ">= 1.9"

  required_providers {
    # Still needed to remove the old free-offer database from state. Safe to drop afterwards.
    azapi = {
      source  = "Azure/azapi"
      version = "~> 2.0"
    }
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.0"
    }
  }

  # The storage account name is passed in with -backend-config.
  backend "azurerm" {
    resource_group_name = "rg-banking-tfstate"
    container_name      = "tfstate"
    key                 = "banking-customer-management.tfstate"
    use_azuread_auth    = true
  }
}

provider "azurerm" {
  features {
    key_vault {
      # Purging needs subscription-level access, which the CI identity doesn't have.
      # Soft-deleted vaults expire by themselves, and a rebuild gets a new vault name.
      purge_soft_delete_on_destroy = false
    }
  }

  # The CI identity is limited to one resource group, so it can't register providers.
  resource_provider_registrations = "none"
}
