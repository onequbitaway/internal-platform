resource "aws_db_subnet_group" "db" {
  name       = local.prefix
  subnet_ids = var.private_subnet_ids
}

# RDS keeps the owner password in Secrets Manager and rotates it.
resource "aws_db_instance" "db" {
  identifier                  = local.prefix
  engine                      = "postgres"
  engine_version              = "16"
  instance_class              = var.db_instance_class
  allocated_storage           = var.db_allocated_storage
  storage_type                = "gp3"
  storage_encrypted           = true
  db_name                     = "platform"
  username                    = "platform_owner"
  manage_master_user_password = true
  db_subnet_group_name        = aws_db_subnet_group.db.name
  vpc_security_group_ids      = [aws_security_group.db.id]
  multi_az                    = var.db_multi_az
  publicly_accessible         = false
  backup_retention_period     = 7
  deletion_protection         = true
  skip_final_snapshot         = false
  final_snapshot_identifier   = "${local.prefix}-final"
  auto_minor_version_upgrade  = true
  copy_tags_to_snapshot       = true
}
