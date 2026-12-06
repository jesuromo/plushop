output "products_table" {
  description = "DynamoDB table with the product catalog"
  value       = aws_dynamodb_table.products.name
}
