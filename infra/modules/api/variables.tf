variable "name" {
  description = "Name shared by the function, role and API"
  type        = string
}

variable "source_dir" {
  description = "Folder with the packaged backend (npm run package:lambda)"
  type        = string
}

variable "tables" {
  description = "DynamoDB tables the function uses, by logical name"
  type        = map(object({ name = string, arn = string }))
}

variable "cors_origin" {
  description = "Frontend origin allowed to call the API"
  type        = string
}

variable "log_retention_days" {
  description = "CloudWatch log retention"
  type        = number
}

variable "gateway_parameter" {
  description = "Name of the encrypted SSM parameter with the payment gateway settings (created by hand)"
  type        = string
}
