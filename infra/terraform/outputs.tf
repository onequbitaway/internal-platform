output "alb_dns_name" {
  description = "DNS name of the load balancer. Point the app DNS record to it."
  value       = aws_lb.app.dns_name
}

output "ecr_repository_url" {
  description = "Push the app image to this repository."
  value       = aws_ecr_repository.app.repository_url
}

output "db_endpoint" {
  description = "RDS endpoint (host:port)."
  value       = aws_db_instance.db.endpoint
}

output "db_owner_secret_arn" {
  description = "Secrets Manager ARN of the RDS owner password that RDS manages."
  value       = aws_db_instance.db.master_user_secret[0].secret_arn
}

output "app_secret_arns" {
  description = "Secrets Manager ARNs. Set a value in each before the first deploy."
  value       = { for k, s in aws_secretsmanager_secret.app : k => s.arn }
}
