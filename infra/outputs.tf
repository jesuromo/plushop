output "tables" {
  description = "DynamoDB table names"
  value       = { for key, table in module.database.tables : key => table.name }
}

output "api_url" {
  description = "Public URL of the API"
  value       = module.api.url
}

output "frontend_url" {
  description = "Public URL of the frontend"
  value       = module.frontend.url
}

output "frontend_bucket" {
  description = "Bucket that holds the built frontend"
  value       = module.frontend.bucket
}

output "frontend_distribution_id" {
  description = "Distribution id, to invalidate the cache after an upload"
  value       = module.frontend.distribution_id
}
