variable "name" {
  description = "Name prefix for all resources."
  type        = string
  default     = "internal-platform"
}

variable "environment" {
  description = "Environment name, for example staging or production."
  type        = string
  default     = "staging"
}

variable "region" {
  description = "AWS region."
  type        = string
  default     = "us-east-1"
}

variable "vpc_id" {
  description = "ID of the existing VPC."
  type        = string
}

variable "public_subnet_ids" {
  description = "Public subnets for the load balancer (two or more AZs)."
  type        = list(string)
}

variable "private_subnet_ids" {
  description = "Private subnets for ECS tasks and RDS (two or more AZs). They need a NAT gateway, because the app calls Microsoft Entra ID on the internet."
  type        = list(string)
}

variable "certificate_arn" {
  description = "ACM certificate ARN for the HTTPS listener."
  type        = string
}

variable "app_url" {
  description = "Public URL of the app, for example https://platform.example.com. Better Auth uses it for callbacks."
  type        = string
}

variable "oidc_discovery_url" {
  description = "Entra ID discovery URL: https://login.microsoftonline.com/<tenant-id>/v2.0/.well-known/openid-configuration"
  type        = string
}

variable "oidc_client_id" {
  description = "Entra ID application (client) ID."
  type        = string
}

variable "db_admin_security_group_ids" {
  description = "Security groups of admin hosts in the VPC (for example an SSM bastion) that can connect to RDS."
  type        = list(string)
  default     = []
}

variable "image_tag" {
  description = "Tag of the app image in ECR."
  type        = string
  default     = "latest"
}

variable "desired_count" {
  description = "Number of app tasks."
  type        = number
  default     = 2
}

variable "task_cpu" {
  description = "Fargate task CPU units."
  type        = number
  default     = 512
}

variable "task_memory" {
  description = "Fargate task memory in MiB."
  type        = number
  default     = 1024
}

variable "db_instance_class" {
  description = "RDS instance class."
  type        = string
  default     = "db.t4g.small"
}

variable "db_allocated_storage" {
  description = "RDS storage in GiB."
  type        = number
  default     = 20
}

variable "db_multi_az" {
  description = "Run RDS in more than one AZ."
  type        = bool
  default     = true
}

variable "integrations_mode" {
  description = "Integration mode: mock or live."
  type        = string
  default     = "mock"

  validation {
    condition     = contains(["mock", "live"], var.integrations_mode)
    error_message = "Use mock or live."
  }
}
