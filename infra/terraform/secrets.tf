# Terraform makes the secrets but does not set their values. An operator sets each value one time:
#   aws secretsmanager put-secret-value --secret-id <arn> --secret-string <value>
# The app role "app" has no UPDATE or DELETE on the audit log. Make it before the first deploy (see README.md).
locals {
  secrets = {
    DATABASE_URL           = "Postgres URL for the app role"
    DATABASE_MIGRATION_URL = "Postgres URL for the owner role. Only the migrate container reads it."
    BETTER_AUTH_SECRET     = "Better Auth signing secret, 32 characters or more"
    OIDC_CLIENT_SECRET     = "Entra ID client secret"
  }
}

resource "aws_secretsmanager_secret" "app" {
  for_each    = local.secrets
  name        = "${local.prefix}/${each.key}"
  description = each.value
}
