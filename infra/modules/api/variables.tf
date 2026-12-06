variable "name" {
  description = "Name shared by the function, role and API"
  type        = string
}

variable "source_dir" {
  description = "Folder with the packaged backend (npm run package:lambda)"
  type        = string
}

variable "table_name" {
  description = "DynamoDB table with the products"
  type        = string
}

variable "table_arn" {
  description = "ARN of the products table, the only resource the function may read"
  type        = string
}

variable "cors_origin" {
  description = "Frontend origin allowed to call the API"
  type        = string
}

variable "log_retention_days" {
  description = "CloudWatch log retention"
  type        = number
}
