# Plushop 🧸

Plush toy store with a 5-step credit card checkout, built as a monorepo.

```
Product page → Card / Delivery info → Summary → Final status → Product page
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
   └─────HTTPS──> API Gateway (HTTP API) ──> Lambda (NestJS) ──> DynamoDB
                                                 └──> Payment gateway (sandbox)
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

```bash
npm run install:all
cp backend/.env.example backend/.env   # fill in sandbox keys
npm --prefix backend run seed          # loads the dummy products
npm --prefix backend run start:dev
npm --prefix frontend run dev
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
| `backend/` | 235   | 99.78%     | 86.75%   | 99.29%    | 99.88% |
| `frontend/`| 100   | 98.91%     | 99.01%   | 95.94%    | 98.77% |

## Future improvements

- **Webhook and scheduled reconciliation.** A transaction stays `PENDING` when the payment gateway does not answer,
  and today it is only resolved when someone reads it. Planned: an endpoint for the gateway events (checksum check,
  then the payment is read again with the existing use case) and a scheduled job (EventBridge Scheduler and Lambda)
  for the old `PENDING` transactions. Not built because the sandbox account of this exercise is shared and accepts a
  single events URL per environment. The same job would recover the attempts that never got a gateway id (the
  charge timed out) by searching the gateway with `GET /transactions?reference=<transaction id>`, releasing the
  order when nothing is found (see Known limitations in [backend/README.md](backend/README.md#known-limitations)).
- **Pagination of the catalog.** `GET /products` scans the whole table, which is fine for a small dummy catalog.
