variable "resource_group_name" {
  type    = string
  default = "rg-banking-demo"
}

variable "compute_location" {
  description = "Region for the API and database. Trial subscriptions can only use some regions."
  type        = string
  default     = "westus3"
}

variable "static_web_app_location" {
  description = "Static Web Apps is only available in some regions."
  type        = string
  default     = "eastus2"
}

variable "app_service_sku" {
  description = "B1 stays warm. F1 is free, but sleeps when idle."
  type        = string
  default     = "B1"

  validation {
    condition     = contains(["F1", "B1"], var.app_service_sku)
    error_message = "Use F1 or B1."
  }
}

variable "demo_password" {
  description = "Password for the fictional demo accounts. It's shown on the login page."
  type        = string
  sensitive   = true
}
