# Plushop 🧸

Plush toy store with a card checkout in four steps, built as a monorepo.

```
Product page → Card and delivery info → Summary → Final status → back to the product page
```

## Repository structure

| Folder      | Stack                                   |
| ----------- | --------------------------------------- |
| `frontend/` | Vue 3 + Vite + Vuex 4 + Vue Router + Jest (SPA) |
| `backend/`  | NestJS 11 (Hexagonal + ROP) + Jest      |
| `infra/`    | OpenTofu / Terraform (HCL)              |

Each folder has its own README: [`frontend/`](frontend/README.md), [`backend/`](backend/README.md) and
[`infra/`](infra/README.md) (deployment).

## Architecture

```
Browser ──HTTPS──> CloudFront ──> S3 (Vue SPA)
   ├─────HTTPS──> Payment gateway (card token and terms, public key)
   └─────HTTPS──> API Gateway (HTTP API) ──> Lambda (NestJS) ──> DynamoDB
                                                 ├──> SSM Parameter Store (gateway keys)
                                                 └──> Payment gateway (sandbox, private key)
```

## Live URLs

- Frontend: https://d3onlj2r80st36.cloudfront.net
- API: https://94yet0krg4.execute-api.us-east-1.amazonaws.com
- Swagger (API documentation): https://94yet0krg4.execute-api.us-east-1.amazonaws.com/docs

## Data model

Four DynamoDB tables, one per entity, all accessed by primary key:

| Table                | Holds                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------- |
| `plushop-products`   | Catalog and stock.                                                                      |
| `plushop-customers`  | Name, email and phone of the buyer.                                                     |
| `plushop-orders`     | Items with the price paid, fees, delivery data, order status and the last payment attempt. |
| `plushop-transactions` | One payment attempt each, with the gateway id and the last gateway answer.            |

The full design (attributes, keys, state machines, atomic writes and the reasoning behind them) is in
[`backend/README.md`](backend/README.md#data-model).

## Running locally

There is no local database: the backend uses the DynamoDB tables created by [`infra/`](infra/README.md), so deploy
it first and have an AWS profile.

```bash
npm run install:all
cp backend/.env.example backend/.env     # AWS profile, table names (tofu output) and sandbox keys
cp frontend/.env.example frontend/.env   # API URL and gateway public settings
npm --prefix backend run seed            # loads the dummy products into the deployed table
npm --prefix backend run start:dev
npm --prefix frontend run dev            # http://localhost:5173
```

The API listens on `http://localhost:3000`, with its Swagger documentation at `http://localhost:3000/docs`.

| Endpoint                                | Description                                              |
| --------------------------------------- | -------------------------------------------------------- |
| `GET /products`                         | Lists the catalog                                        |
| `GET /products/:productId`              | Returns one product                                      |
| `POST /customers`                       | Creates a customer                                       |
| `POST /orders`                          | Creates an order and returns its price breakdown         |
| `GET /orders/:orderId`                  | Returns an order                                         |
| `GET /deliveries/:orderId`              | Returns the delivery of an order                         |
| `POST /orders/:orderId/transactions`    | Starts a payment attempt with a card token and the terms |
| `GET /transactions/:transactionId`      | Returns the status of a payment attempt                  |

Details, errors and the payment flow: [`backend/README.md`](backend/README.md).

## Test coverage

Jest, with a minimum of 80% enforced. Run with `npm --prefix backend run test:cov` and `npm --prefix frontend run test:cov`. The pull requests run them with GitHub Actions: each package only when its folder changes.

| Package    | Tests | Statements | Branches | Functions | Lines  |
| ---------- | ----- | ---------- | -------- | --------- | ------ |
| `backend/` | 241   | 99.78%     | 86.15%   | 99.28%    | 99.88% |
| `frontend/`| 123   | 99.14%     | 99.11%   | 96.96%    | 99.04% |

## Future improvements

- **Webhook for the gateway events.** An endpoint that checks the checksum of each event and then reads the payment
  again with the existing use case, so a payment is completed without waiting for the browser. Not built because
  the sandbox account of this exercise is shared and accepts a single events URL per environment.
- **Scheduled reconciliation.** A job (EventBridge Scheduler and Lambda) for old `PENDING` transactions, which today
  are only resolved when someone reads them. It would also recover the attempts that never got a gateway id (the
  charge timed out) by searching with `GET /transactions?reference=<transaction id>`, and release the order when
  nothing is found (see [Known limitations](backend/README.md#known-limitations)).
- **Pagination of the catalog.** `GET /products` scans the whole table, which is fine for a small dummy catalog.
