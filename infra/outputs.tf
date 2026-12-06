output "tables" {
  description = "DynamoDB table names"
  value       = { for key, table in module.database.tables : key => table.name }
}

output "api_url" {
  description = "Public URL of the API"
  value       = module.api.url
}
