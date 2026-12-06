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
  description = "CloudWatch log retention (kept short to stay in the free tier)"
  type        = number
  default     = 7
}
