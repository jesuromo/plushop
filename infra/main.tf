module "database" {
  source = "./modules/database"

  project = var.project
}

module "api" {
  source = "./modules/api"

  name               = "${var.project}-api"
  source_dir         = "${path.module}/../backend/build/lambda"
  tables             = module.database.tables
  cors_origin        = coalesce(var.cors_origin, module.frontend.url)
  gateway_parameter  = "/${var.project}/gateway"
  log_retention_days = var.log_retention_days
}

module "frontend" {
  source = "./modules/frontend"

  name           = "${var.project}-web"
  api_region     = var.aws_region
  gateway_origin = var.gateway_origin
}
