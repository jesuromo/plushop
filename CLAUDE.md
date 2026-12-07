# Plushop

A plush toy store with a card checkout against a payment gateway sandbox. Monorepo:
`backend/` (NestJS 11), `frontend/` (Vue 3 + Vuex 4 + Vite), `infra/` (OpenTofu). Public GitHub repo.
Docs: `README.md` (overview, coverage), `backend/README.md` (architecture, data model, API, payment flow),
`infra/README.md` (deployment).

## Rules of the repository (from the test statement)

- Never write the name of the gateway's company in the repo, commits or docs. Say "payment gateway".
- Never commit keys or secrets. Sandbox only. The gateway keys live in the SSM `SecureString` parameter
  `/plushop/gateway` (JSON: baseUrl, publicKey, privateKey, integritySecret) and in the ignored `backend/.env`
  and `frontend/.env`. Never print them.
- Vuex is mandatory in the frontend. Jest coverage above 80% is required in both packages.
- The README must keep the data model, the test coverage and the Swagger URL.

## How to work with the owner

- Code, comments, commits and READMEs are in English, with no emojis.
- The owner makes every commit, push and PR (merge commits, no squash). Never commit or push: leave the changes
  and give the commands.
- Go step by step and keep things simple. As few packages as possible, only standard ones. Ask before adding one.
- Descriptive names (`properties`, not `props`). Prettier `printWidth` 110.
- The owner is a backend engineer with little frontend experience: explain frontend choices briefly.

## Commands

```bash
npm --prefix backend run test:cov     # unit and e2e, 80% threshold
npm --prefix frontend run test:cov    # Jest with jsdom, 80% threshold
npm --prefix backend run lint         # eslint (also run tsc: npx tsc -p backend/tsconfig.json --noEmit)
npm --prefix frontend run lint        # eslint + prettier (lint:fix to format)
npm --prefix backend run seed         # loads the dummy products and restores stock
npm --prefix backend run package:lambda && tofu -chdir=infra apply    # deploy (AWS_PROFILE from backend/.env)
npm --prefix frontend run dev         # http://localhost:5173
# deploy the frontend (AWS session open, frontend/.env with the gateway settings; details in infra/README.md)
VITE_API_URL=$(tofu -chdir=infra output -raw api_url) npm --prefix frontend run build
aws s3 sync frontend/dist s3://$(tofu -chdir=infra output -raw frontend_bucket) --delete
aws cloudfront create-invalidation --paths "/*" --distribution-id $(tofu -chdir=infra output -raw frontend_distribution_id)
```

## Backend conventions

- Hexagonal: `domain/`, `application/{ports/in,ports/out,use-cases}`, `infrastructure/{http,persistence,payment,system}`.
  Ports are abstract classes (no injection tokens); adapters use `implements`.
- ROP: own `Result` and `AsyncResult` in `src/shared`. Use cases return them; only controllers `match` and throw via
  `toHttpException`. Errors are unions with a `type` field. Never leak internal or gateway details to clients.
- Entities: private constructor, static `create` returning a `Result`, `readonly properties`, immutable transitions.
- `Money` is integer minor units plus ISO code (only COP). Pricing is derived from the order items, never stored.
- One DynamoDB table per entity, ElectroDB, key `pk` only. Payment writes are atomic conditional
  `TransactWriteItems` (`OrderPayments` port). Stock is taken when a payment attempt starts and returned if it fails.
- Test helpers live in `backend/test/utils` (in-memory repos, fake gateway, fake DynamoDB). `test/setup-env.ts` sets
  fake gateway settings so no test can reach the real gateway.
- Conditions of DynamoDB writes cannot be checked with the fake: verify them with a temporary script against the real
  tables and delete it afterwards.

## Frontend

Plain JavaScript, no TypeScript, no UI library, one Vuex store. Vue Router 4 is used only for the address of the
result (`/?transaction=<id>`). Only named imports (no `import *`, no
barrel files). Layout of `frontend/src`: `api/` (http, products, orders, gateway), `store/` (`index.js`,
`mutations.js` named after events, `progress.js` for localStorage, `actions/`), `utils/` (card, format, validation as pure functions),
`pages/` (`ShopPage.vue`, the only page), `components/`, `styles/` (one CSS file per area). The state is one single store on purpose (no Vuex modules). No generic mutation: components only dispatch
actions, actions commit the event mutations (`PRODUCTS_LOADED`, `ORDER_CREATED`, `TRANSACTION_RECEIVED`...).

The card goes from the browser straight to the gateway (public key) and only the token reaches the API; neither is
persisted. Before paying, the summary shows the gateway terms (read by the browser from `/merchants/<public key>`);
the checkbox is required and its single-use `acceptanceToken` goes with `POST /orders/:id/transactions`. Only the
mandatory gateway fields are implemented (no personal data authorization). Progress is kept in `localStorage`. The card form is a modal and the summary a bottom sheet
(`OverlayPanel.vue`, one persistent layer; the panel is replaced and animated when the step changes).

The result page is `/?transaction=<id>` (no infra change: same path, only a query string). Vuex stays the source of
truth; `ShopPage.vue` mirrors the transaction id in the address with `router.replace` and, if the address has one,
dispatches `loadTransaction(id)` on start. The API does the work (`GET /transactions/:id` reads the database, asks the
gateway if `PENDING`, settles atomically). The store polls every 3 s, 10 tries, then "Check again" (`payment.js`).
A refresh while `POST /orders/:id/transactions` is waiting is recovered by `recoverPayment` (`payment.js`): the
persisted `paying` marker makes `resume` read `GET /orders/:id` (two reads, 3 s apart) and open `lastTransactionId`,
which the API writes atomically with the reservation before calling the gateway. `ShopPage.vue` adds a
`beforeunload` warning while the request is on its way (best effort, mobile may skip it).

Tests: Jest 29 (the Vue packages need it, the backend uses 30), jsdom, `@vue/test-utils`. `src/config.js` is replaced by
`test/config.js` (it reads `import.meta.env`, only Vite understands it). Only `main.js`, `router.js` and `config.js` are
out of the coverage. `test/helpers/fakeStore.js` builds a store with spy actions for the component tests.

## Deployed

Frontend: https://d3onlj2r80st36.cloudfront.net (private S3 + CloudFront, default HTTPS certificate, security headers).
The CSP allows images from any HTTPS site (the seed uses external image links; the frontend shows the initial of the
product if one fails to load). The gateway origin for the CSP lives in `infra/terraform.tfvars` (ignored; template `terraform.tfvars.example`).
API: https://94yet0krg4.execute-api.us-east-1.amazonaws.com (Swagger at `/docs`), region us-east-1, Lambda + HTTP API +
DynamoDB. `cors_origin` defaults to the CloudFront URL (one origin only); to use the deployed API from the local frontend apply with
`-var cors_origin=http://localhost:5173`.

## CI

`.github/workflows/backend.yml` and `frontend.yml` run on pull requests that change `backend/**` or `frontend/**`
(each one only for its folder). Backend: eslint, tsc, `test:cov`. Frontend: eslint, `test:cov` and build. No secrets.

## Status and pending

Done and merged into `main`: backend contract (products, customers, orders, deliveries, transactions), payment flow
with atomic writes, backend docs, frontend (restructured, modal and bottom sheet, validations, phone of 7 to 15
digits shown as 3, 3 and the rest), Jest tests of the frontend above 80%, GitHub Actions for tests on pull requests
(both jobs checked on a real PR), branch protection, the deployment of the frontend (S3 + CloudFront, security
headers, `cors_origin` set, checked by hand with an approved and a declined payment) and the logs of the backend
(deployed and checked: a declined payment shows its log, and `/docs` shows the corrected schema).
The README lists the not-yet-built ideas under "Future improvements".

Decided: no deployment workflow (only the CI of tests).

Logs of the Lambda: level `log` in `lambda.ts` (the info level of Nest), the start and end of a payment attempt in
`TransactionsController`, the parameters and status of each gateway call in `HttpPaymentGateway`, and the client
errors (4xx) as warnings with method, path, status and message (`HttpExceptionFilter`, which extends the Nest base
filter). There is no log per request on purpose. Never log the card token, the keys, the customer email, the
signature or the gateway body.

Left as future improvements (in the README): the webhook for the gateway events and the scheduled reconciliation of
old `PENDING` transactions, because the sandbox account is shared and accepts one events URL per environment. Design:
verify the checksum, find the transaction by `reference`, re-read the payment with the existing use case (never trust
the status in the body). It would need an `eventsSecret` field in `/plushop/gateway`. The `redirect_url` of
`POST /transactions` is not the webhook (it only redirects the customer's browser).

Pending, in this order:
1. Optional: the "Payment read" log repeats every 2 s while a payment is pending; log only when the status changes
   if it is too noisy.
