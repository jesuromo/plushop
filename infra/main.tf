module "database" {
  source = "./modules/database"

  project = var.project
}

module "api" {
  source = "./modules/api"

  name               = "${var.project}-api"
  source_dir         = "${path.module}/../backend/build/lambda"
  tables             = module.database.tables
  cors_origin        = var.cors_origin
  gateway_parameter  = "/${var.project}/gateway"
  log_retention_days = var.log_retention_days
}
