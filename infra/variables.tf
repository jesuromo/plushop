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
  description = "Frontend origin allowed to call the API"
  type        = string
  default     = "http://localhost:5173"
}
