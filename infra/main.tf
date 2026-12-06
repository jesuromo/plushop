module "database" {
  source = "./modules/database"

  project = var.project
}

# The table already existed at the root: this keeps it instead of recreating it.
moved {
  from = aws_dynamodb_table.products
  to   = module.database.aws_dynamodb_table.products
}

module "api" {
  source = "./modules/api"

  name               = "${var.project}-api"
  source_dir         = "${path.module}/../backend/build/lambda"
  table_name         = module.database.products_table_name
  table_arn          = module.database.products_table_arn
  cors_origin        = var.cors_origin
  log_retention_days = var.log_retention_days
}
