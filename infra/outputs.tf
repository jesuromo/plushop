output "products_table" {
  description = "DynamoDB table with the product catalog"
  value       = module.database.products_table_name
}

output "api_url" {
  description = "Public URL of the API"
  value       = module.api.url
}
