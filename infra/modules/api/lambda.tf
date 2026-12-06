data "archive_file" "api" {
  type        = "zip"
  source_dir  = var.source_dir
  output_path = "${path.root}/build/${var.name}.zip"
}

# Lambda writes to /aws/lambda/<function name>. Creating the group here sets its retention.
resource "aws_cloudwatch_log_group" "api" {
  name              = "/aws/lambda/${var.name}"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "api" {
  function_name = var.name
  role          = aws_iam_role.api.arn
  runtime       = "nodejs24.x"
  architectures = ["arm64"]
  handler       = "dist/lambda.handler"
  memory_size   = 1024 # CPU scales with memory, which shortens cold starts
  timeout       = 15

  filename         = data.archive_file.api.output_path
  source_code_hash = data.archive_file.api.output_base64sha256

  environment {
    variables = merge(
      { for key, table in var.tables : "${upper(key)}_TABLE" => table.name },
      {
        CORS_ORIGIN          = var.cors_origin
        GATEWAY_CONFIG_PARAM = var.gateway_parameter
        NO_COLOR             = "1"
      },
    )
  }

  depends_on = [aws_cloudwatch_log_group.api]
}
