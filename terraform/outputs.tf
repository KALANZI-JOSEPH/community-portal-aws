output "website_url" {
  description = "Public URL of the deployed web application"
  value       = "http://${aws_s3_bucket_website_configuration.web.website_endpoint}"
}

output "website_bucket" {
  description = "S3 bucket that holds the built React app"
  value       = aws_s3_bucket.web.bucket
}

output "api_url" {
  description = "Base URL of the FastAPI backend"
  value       = aws_apigatewayv2_api.api.api_endpoint
}

output "lambda_function_name" {
  value = aws_lambda_function.api.function_name
}
