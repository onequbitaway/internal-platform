# AWS infrastructure

This Terraform makes the AWS resources for one environment of the app. CI checks the format and validates the configuration. CI does not apply it.

## Resources

| File         | Resources                                                         |
| ------------ | ----------------------------------------------------------------- |
| `alb.tf`     | Application Load Balancer, HTTPS listener, HTTP to HTTPS redirect |
| `ecs.tf`     | ECS cluster, Fargate task definition and service, CloudWatch logs |
| `rds.tf`     | RDS Postgres 16, encrypted, more than one AZ                      |
| `secrets.tf` | Secrets Manager secrets for the app                               |
| `ecr.tf`     | ECR repository for the app image                                  |
| `iam.tf`     | Task execution role and task role                                 |
| `network.tf` | Security groups for the load balancer, the tasks and the database |

The configuration uses a VPC that you have. It does not make a VPC.

## Migrations

Each ECS task has two containers. They use the same image. The `migrate` container runs `bun migrate.js` and then stops. The `app` container starts only when `migrate` succeeds.

An advisory lock makes the tasks apply the migrations one at a time. Only `migrate` gets the owner password. It reads the password from the secret that RDS rotates.

## First deploy

1. Configure the S3 backend in a `backend.hcl` file. Then run `terraform init -backend-config=backend.hcl`.
2. Set the variables in a `terraform.tfvars` file. Do not commit it.
3. Run `terraform apply -target=aws_ecr_repository.app -target=aws_secretsmanager_secret.app -target=aws_db_instance.db`.
4. Connect to the database as the owner from a host in the VPC, for example an SSM bastion. Add the security group of the host to `db_admin_security_group_ids`. The `db_owner_secret_arn` output has the owner password. Make the `app` role with the statements in `tooling/db/init.sql`. Give it a strong password. Replace `postgres` with `platform_owner`.
5. Set a value in each secret in the `app_secret_arns` output.
6. Build the image. Push it to the repository in the `ecr_repository_url` output with an immutable tag.
7. Run `terraform apply -var image_tag=<tag>`.

## Next steps

- Add a deploy workflow with GitHub OIDC to AWS. It pushes the image and applies the Terraform.
- Add autoscaling for the ECS service.
- Add a web application firewall to the load balancer.
