# Plushop

A plush toy store with a card checkout against a payment gateway sandbox. Monorepo: `backend/` (NestJS 11),
`frontend/` (Vue 3 + Vuex 4 + Vite), `infra/` (OpenTofu). Public GitHub repo. Each folder has a README with the
details (architecture, data model, payment flow, deployment); read it before changing an area.

## Rules of the repository (from the test statement)

- Never write the name of the gateway's company in the repo, commits or docs. Say "payment gateway".
- Never commit keys or secrets. Sandbox only. The gateway keys live in the SSM `SecureString` parameter
  `/plushop/gateway` (JSON: baseUrl, publicKey, privateKey, integritySecret) and in the ignored `backend/.env`
  and `frontend/.env`. Never print them.
- Vuex is mandatory in the frontend. Jest coverage above 80% is required in both packages.
- The README must keep the data model, the test coverage and the Swagger URL.

## How to work with the owner

- Code, comments, commits and READMEs are in English, with no emojis (the only exception is the one in the title
  of the root README).
- The owner makes every commit, push and PR (merge commits, no squash). Never commit or push: leave the changes
  and give the commands.
- Go step by step and keep things simple. As few packages as possible, only standard ones. Ask before adding one.
- Descriptive names (`properties`, not `props`). Prettier `printWidth` 110. Only named imports (no `import *`, no
  barrel files).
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

The deployed API allows one origin (the CloudFront URL). To use it from the local frontend, apply with
`-var cors_origin=http://localhost:5173`. CI (GitHub Actions, no secrets) runs lint and `test:cov` on pull requests,
each package only when its folder changes. No deployment workflow (decided).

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
  fake gateway settings so no test can reach the real gateway. Jest 30.
- Conditions of DynamoDB writes cannot be checked with the fake: verify them with a temporary script against the real
  tables and delete it afterwards.
- Never log the card token, the keys, the customer email, the signature or the gateway body. No log per request.

## Frontend conventions

- Plain JavaScript, no TypeScript, no UI library. One Vuex store without modules (on purpose). Components only
  dispatch actions; actions commit mutations named after events (`ORDER_CREATED`...). No generic mutation.
- Vue Router 4 only for the address of the result (`/?transaction=<id>`). The card and its token are never persisted;
  the progress is kept in `localStorage`. Only the mandatory gateway fields are implemented (no personal data
  authorization). The flow is described in `frontend/README.md`.
- Tests: Jest 29 (the Vue packages need it), jsdom, `@vue/test-utils`. `src/config.js` is replaced by
  `test/config.js` (it reads `import.meta.env`, only Vite understands it). `test/helpers/fakeStore.js` builds a store
  with a spy for every real action.

## Status and pending

Everything is merged into `main` and deployed to AWS.

Known limitation (in `backend/README.md`, not fixed on purpose): a charge without answer (timeout) leaves the
transaction `PENDING` without `gatewayTransactionId` and the order blocked. The fix belongs to the future
reconciliation job: `GET /transactions?reference=<transaction id>` (private key).

Future webhook (in the README): it would need an `eventsSecret` field in `/plushop/gateway`. The `redirect_url` of
`POST /transactions` is not the webhook (it only redirects the customer's browser).

Pending:
1. Optional: the "Payment read" log repeats every 3 s while a payment is pending; log only when the status changes
   if it is too noisy.
