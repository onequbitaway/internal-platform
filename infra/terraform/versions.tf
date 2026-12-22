terraform {
  required_version = ">= 1.9"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Configure the remote state backend before the first apply. CI runs "init -backend=false".
  backend "s3" {}
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      app         = var.name
      environment = var.environment
      managed_by  = "terraform"
    }
  }
}
