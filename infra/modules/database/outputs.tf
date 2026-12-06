output "tables" {
  description = "Name and ARN of every table, by logical name (products, customers, ...)"
  value = {
    for key, table in aws_dynamodb_table.table : key => { name = table.name, arn = table.arn }
  }
}
