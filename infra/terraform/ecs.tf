locals {
  prefix   = "${var.name}-${var.environment}"
  app_port = 3000
  image    = "${aws_ecr_repository.app.repository_url}:${var.image_tag}"

  log_config = {
    logDriver = "awslogs"
    options = {
      awslogs-group         = aws_cloudwatch_log_group.app.name
      awslogs-region        = var.region
      awslogs-stream-prefix = "ecs"
    }
  }
}

resource "aws_cloudwatch_log_group" "app" {
  name              = "/ecs/${local.prefix}"
  retention_in_days = 30
}

resource "aws_ecs_cluster" "main" {
  name = local.prefix

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# Each task runs the migrate container first. The app container starts only when the migrations succeed.
# The migrate container connects as the RDS owner. The app container connects as the "app" role.
resource "aws_ecs_task_definition" "app" {
  family                   = local.prefix
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.task_cpu
  memory                   = var.task_memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }

  container_definitions = jsonencode([
    {
      name             = "migrate"
      image            = local.image
      essential        = false
      command          = ["bun", "migrate.js"]
      logConfiguration = local.log_config
      environment = [{
        name  = "DATABASE_MIGRATION_URL"
        value = "postgres://${aws_db_instance.db.username}@${aws_db_instance.db.endpoint}/${aws_db_instance.db.db_name}?sslmode=require"
      }]
      # The password comes from the secret that RDS rotates. Each new task reads the current value.
      secrets = [{
        name      = "PGPASSWORD"
        valueFrom = "${aws_db_instance.db.master_user_secret[0].secret_arn}:password::"
      }]
    },
    {
      name             = "app"
      image            = local.image
      essential        = true
      portMappings     = [{ containerPort = local.app_port, protocol = "tcp" }]
      logConfiguration = local.log_config
      dependsOn        = [{ containerName = "migrate", condition = "SUCCESS" }]
      environment = [
        { name = "BETTER_AUTH_URL", value = var.app_url },
        { name = "OIDC_DISCOVERY_URL", value = var.oidc_discovery_url },
        { name = "OIDC_CLIENT_ID", value = var.oidc_client_id },
        { name = "INTEGRATIONS_MODE", value = var.integrations_mode },
      ]
      secrets = [
        for k in ["DATABASE_URL", "BETTER_AUTH_SECRET", "OIDC_CLIENT_SECRET"] : {
          name      = k
          valueFrom = aws_secretsmanager_secret.app[k].arn
        }
      ]
    },
  ])
}

resource "aws_ecs_service" "app" {
  name                              = local.prefix
  cluster                           = aws_ecs_cluster.main.id
  task_definition                   = aws_ecs_task_definition.app.arn
  desired_count                     = var.desired_count
  launch_type                       = "FARGATE"
  health_check_grace_period_seconds = 60

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [aws_security_group.app.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.app.arn
    container_name   = "app"
    container_port   = local.app_port
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  depends_on = [aws_lb_listener.https]
}
