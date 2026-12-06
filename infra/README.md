# Infra (OpenTofu)

Infrastructure as code for Plushop, written in HCL and applied with [OpenTofu](https://opentofu.org)
(compatible with Terraform: replace `tofu` with `terraform`).

## Structure

```
infra/
├── main.tf          # wires the modules together
├── outputs.tf       # API URL, table names, frontend URL and bucket
└── modules/
    ├── database/    # DynamoDB tables
    ├── api/         # Lambda, IAM role and API Gateway
    └── frontend/    # private S3 bucket, CloudFront with HTTPS and security headers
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

## Frontend

The built site lives in a private S3 bucket and is served only through CloudFront (origin access control), with
the default `*.cloudfront.net` HTTPS certificate: no domain is needed. The distribution adds these headers:
HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` and a Content Security Policy that only
lets the page call itself, the API (`*.execute-api.<region>.amazonaws.com`) and the payment gateway.

The gateway origin (scheme and host, no path) goes in the policy, so it is a required variable. It is not stored
in the repository: copy `terraform.tfvars.example` to `terraform.tfvars` (ignored by git) and set it once.

```bash
cp infra/terraform.tfvars.example infra/terraform.tfvars    # then edit gateway_origin
tofu -chdir=infra apply      # also sets the API `cors_origin` to the CloudFront URL
```

The first apply takes a few minutes because CloudFront has to create the distribution. Then build with the
deployed API and upload (the `VITE_GATEWAY_*` values come from `frontend/.env`; the `VITE_*` values are in the
bundle that the browser downloads, so they must never include a private key):

```bash
VITE_API_URL=$(tofu -chdir=infra output -raw api_url) npm --prefix frontend run build
aws s3 sync frontend/dist s3://$(tofu -chdir=infra output -raw frontend_bucket) --delete
aws cloudfront create-invalidation --paths "/*" \
  --distribution-id $(tofu -chdir=infra output -raw frontend_distribution_id)
tofu -chdir=infra output -raw frontend_url
```

To call the API from a local frontend, apply with `-var cors_origin=http://localhost:5173` (only one origin is allowed).

## Redeploy after a code change

Backend:

```bash
npm test
npm --prefix backend run package:lambda
tofu -chdir=infra apply
```

Frontend (needs `frontend/.env` with the gateway settings and an AWS session; OpenTofu is only needed again if
`infra/` changed):

```bash
npm --prefix frontend run test:cov
VITE_API_URL=$(tofu -chdir=infra output -raw api_url) npm --prefix frontend run build
aws s3 sync frontend/dist s3://$(tofu -chdir=infra output -raw frontend_bucket) --delete
aws cloudfront create-invalidation --paths "/*" \
  --distribution-id $(tofu -chdir=infra output -raw frontend_distribution_id)
```

`VITE_API_URL` given on the command line wins over the one in `frontend/.env` (which usually points to the local
backend). The invalidation makes CloudFront serve the new `index.html` right away instead of the cached one.

## Tear down

```bash
tofu -chdir=infra destroy    # also deletes the table and its data
```

The state bucket is kept. To remove it, empty it first (it is versioned).

## Notes

- `cors_origin` defaults to the CloudFront URL. The API allows a single origin.
- Free tier: CloudFront (1 TB and 10 million requests a month, always free) and the first 1,000 invalidation paths a
  month. S3 storage is free for 12 months and costs cents afterwards.
