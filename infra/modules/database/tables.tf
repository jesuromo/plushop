# Every table is addressed by a single `pk`, whose format is defined by the application (ElectroDB).
locals {
  tables = toset(["products", "customers", "orders", "transactions"])
}

resource "aws_dynamodb_table" "table" {
  for_each = local.tables

  name         = "${var.project}-${each.key}"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"

  attribute {
    name = "pk"
    type = "S"
  }
}

# Keeps the products table that already existed before the tables shared one definition.
moved {
  from = aws_dynamodb_table.products
  to   = aws_dynamodb_table.table["products"]
}
