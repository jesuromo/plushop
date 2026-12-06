# Infra (OpenTofu)

Infrastructure as code for Plushop, written in HCL and applied with [OpenTofu](https://opentofu.org)
(fully compatible with Terraform: replace `tofu` with `terraform`).

## One-time setup

```bash
# 1. Remote state bucket (versioned)
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
aws s3api create-bucket --bucket plushop-tfstate-$ACCOUNT_ID --region us-east-1
aws s3api put-bucket-versioning --bucket plushop-tfstate-$ACCOUNT_ID \
  --versioning-configuration Status=Enabled

# 2. Backend config
cp backend.hcl.example backend.hcl   # set the bucket name
tofu init -backend-config=backend.hcl
```

## Deploy

```bash
tofu plan
tofu apply
```
