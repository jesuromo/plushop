# 🧸 Plushop

Plush toy store with a 5-step credit card checkout, built as a monorepo.

```
Product page → Card / Delivery info → Summary → Final status → Product page
```

## Repository structure

| Folder      | Stack                                   |
| ----------- | --------------------------------------- |
| `frontend/` | Vue 3 + Vite + Vuex 4 + Jest (SPA)      |
| `backend/`  | NestJS 11 (Hexagonal + ROP) + Jest      |
| `infra/`    | OpenTofu / Terraform (HCL)              |

## Architecture

```
Browser ──HTTPS──> CloudFront ──> S3 (Vue SPA)
   └─────HTTPS──> API Gateway (HTTP API) ──> Lambda (NestJS) ──> DynamoDB
                                                 └──> Payment gateway (sandbox)
EventBridge Scheduler ──> Lambda (reconciliation of PENDING transactions)
```

## Live URLs

- Frontend: _TBD_
- API / Swagger: _TBD_

## Data model

_TBD_

## Running locally

```bash
npm run install:all
cp backend/.env.example backend/.env   # fill in sandbox keys
npm --prefix backend run seed          # loads the dummy products
npm --prefix backend run start:dev
npm --prefix frontend run dev
```

The API listens on `http://localhost:3000`, with its Swagger documentation at `http://localhost:3000/docs`.

| Endpoint                   | Description          |
| -------------------------- | -------------------- |
| `GET /products`            | Lists the catalog    |
| `GET /products/:productId` | Returns one product  |

## Test coverage

_TBD_
