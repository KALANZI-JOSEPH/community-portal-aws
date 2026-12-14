variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "eu-west-1"
}

variable "project_name" {
  description = "Prefix used to name resources"
  type        = string
  default     = "community-portal"
}

variable "environment" {
  description = "Deployment environment label"
  type        = string
  default     = "prod"
}

variable "build_id" {
  description = "Build identifier (commit SHA) injected by the pipeline and reported by the API"
  type        = string
  default     = "local-dev"
}

variable "lambda_zip_path" {
  description = "Path to the packaged FastAPI backend (created by scripts/build_lambda.sh)"
  type        = string
  default     = "../backend/lambda.zip"
}
