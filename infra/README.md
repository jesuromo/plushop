# Infra (OpenTofu)

Infrastructure as code for Plushop, written in HCL and applied with [OpenTofu](https://opentofu.org)
(compatible with Terraform: replace `tofu` with `terraform`).

## Structure

```
infra/
├── main.tf          # wires the modules together
├── outputs.tf       # API URL, table names
└── modules/
    ├── database/    # DynamoDB tables
    └── api/         # Lambda, IAM role and API Gateway
```

## Prerequisites

`node`, `npm`, AWS CLI v2 and OpenTofu, with AWS credentials configured (the examples use an SSO profile).

```bash
aws sso login --profile <profile>
export AWS_PROFILE=<profile>
```

## One-time setup: remote state bucket

OpenTofu needs the bucket before it can store its state, so it is the only resource created by hand.

```bash
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
BUCKET=plushop-tfstate-$ACCOUNT_ID

aws s3api create-bucket --bucket $BUCKET --region us-east-1
aws s3api put-bucket-versioning --bucket $BUCKET --versioning-configuration Status=Enabled
aws s3api put-public-access-block --bucket $BUCKET --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api put-bucket-lifecycle-configuration --bucket $BUCKET --lifecycle-configuration \
  '{"Rules":[{"ID":"expire-old-state","Status":"Enabled","Filter":{},"NoncurrentVersionExpiration":{"NoncurrentDays":30}}]}'

cp backend.hcl.example backend.hcl   # set the bucket name
tofu init -backend-config=backend.hcl
```

## One-time setup: payment gateway settings

The gateway keys are never in the repository, the state or the function settings. They live in one encrypted
SSM parameter that the Lambda reads at start-up (free tier). Create it by hand, replacing the placeholders
with the sandbox values:

```bash
aws ssm put-parameter --name /plushop/gateway --type SecureString --overwrite --value \
  '{"baseUrl":"<sandbox url>","publicKey":"<public key>","privateKey":"<private key>","integritySecret":"<integrity secret>"}'
```

## Deploy

Package the backend first: OpenTofu zips `backend/build/lambda`, which must exist before `plan`.

```bash
npm run install:all
npm test
npm --prefix backend run package:lambda

cd infra
tofu plan
tofu apply
```

Then load the dummy products (needs `backend/.env`, see `backend/.env.example`) and check the API:

```bash
npm --prefix backend run seed                  # once; running it again restores the stock
curl "$(tofu output -raw api_url)/products"
aws logs tail /aws/lambda/plushop-api --since 10m
```

## Redeploy after a code change

```bash
npm test
npm --prefix backend run package:lambda
tofu -chdir=infra apply
```

## Tear down

```bash
tofu -chdir=infra destroy    # also deletes the table and its data
```

The state bucket is kept. To remove it, empty it first (it is versioned).

## Notes

- Set `cors_origin` to the frontend origin once it exists (it defaults to `http://localhost:5173`).
