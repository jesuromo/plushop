variable "project" {
  description = "Project name, used as prefix for every resource"
  type        = string
  default     = "plushop"
}

variable "aws_region" {
  description = "AWS region to deploy to"
  type        = string
  default     = "us-east-1"
}

variable "log_retention_days" {
  description = "CloudWatch log retention"
  type        = number
  default     = 7
}

variable "cors_origin" {
  description = "Origin allowed to call the API. By default, the deployed frontend (set http://localhost:5173 to use the API from a local frontend)"
  type        = string
  default     = null
}

variable "gateway_origin" {
  description = "Origin of the payment gateway (scheme and host, no path; a leading *. wildcard is allowed), allowed by the content security policy. Set it in infra/terraform.tfvars (see terraform.tfvars.example)"
  type        = string
}
