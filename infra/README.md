# Infra (OpenTofu)

Infrastructure as code for Plushop, written in HCL and applied with [OpenTofu](https://opentofu.org)
(compatible with Terraform: replace `tofu` with `terraform`).

## Structure

```
infra/
├── main.tf                    # wires the modules together
├── variables.tf               # project name, region, log retention, cors_origin, gateway_origin
├── versions.tf                # OpenTofu and provider versions, remote state
├── outputs.tf                 # API URL, table names, frontend URL, bucket and distribution id
├── backend.hcl.example        # template of the state bucket settings (backend.hcl is ignored)
├── terraform.tfvars.example   # template of the gateway origin (terraform.tfvars is ignored)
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

## One-time setup: gateway origin

The Content Security Policy of the frontend needs the origin of the payment gateway (scheme and host, no path;
a leading `*.` wildcard is allowed). It is not stored in the repository: copy the template (ignored by git once
copied) and set it.

```bash
cp terraform.tfvars.example terraform.tfvars    # then edit gateway_origin
```

## Deploy

The three one-time steps above must be done before the first apply. Package the backend first: OpenTofu zips `backend/build/lambda`, which must exist before `plan`.

```bash
npm run install:all
npm test
npm --prefix backend run package:lambda

tofu -chdir=infra plan
tofu -chdir=infra apply      # the first apply takes a few minutes: CloudFront creates the distribution
```

Then load the dummy products (needs `backend/.env` with your AWS profile and the table names from
`tofu -chdir=infra output`), check the API and publish the frontend (next section):

```bash
npm --prefix backend run seed                  # once; running it again restores the stock
curl "$(tofu -chdir=infra output -raw api_url)/products"
aws logs tail /aws/lambda/plushop-api --since 10m
```

## Frontend

The built site lives in a private S3 bucket and is served only through CloudFront (origin access control), with
the default `*.cloudfront.net` HTTPS certificate: no domain is needed. The distribution adds these headers:
HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` and a Content Security Policy that only
lets the page call itself, the API (`*.execute-api.<region>.amazonaws.com`) and the payment gateway, and load
images from any HTTPS site (the product images are external links).

The apply also sets the API `cors_origin` to the CloudFront URL. The API allows a single origin: to call it from
a local frontend, apply with `-var cors_origin=http://localhost:5173`.

### Publish the site

Needs an AWS session and `frontend/.env` with the gateway settings. The `VITE_*` values end up in the bundle that
the browser downloads, so they must never include a private key. `VITE_API_URL` on the command line wins over
the one in `frontend/.env` (which usually points to the local backend). The invalidation makes CloudFront serve
the new `index.html` right away instead of the cached one.

```bash
npm --prefix frontend run test:cov
VITE_API_URL=$(tofu -chdir=infra output -raw api_url) npm --prefix frontend run build
aws s3 sync frontend/dist s3://$(tofu -chdir=infra output -raw frontend_bucket) --delete
aws cloudfront create-invalidation --paths "/*" \
  --distribution-id $(tofu -chdir=infra output -raw frontend_distribution_id)
tofu -chdir=infra output -raw frontend_url
```

## Redeploy after a code change

- **Backend:** `npm test`, `npm --prefix backend run package:lambda` and `tofu -chdir=infra apply`.
- **Frontend:** repeat [Publish the site](#publish-the-site). OpenTofu is only needed again if `infra/` changed.

## Tear down

```bash
tofu -chdir=infra destroy    # also deletes the tables with their data and the site bucket
```

The state bucket is kept. To remove it, empty it first (it is versioned).

## Cost

Free tier: CloudFront (1 TB and 10 million requests a month, always free) and the first 1,000 invalidation paths
a month. S3 storage is free for 12 months and costs cents afterwards.
