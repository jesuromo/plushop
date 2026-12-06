# Frontend

Vue 3 + Vuex 4, built with Vite. Plain JavaScript, no router and no UI library.

## Run locally

```bash
cp .env.example .env     # fill in the API URL and the gateway sandbox settings
npm install
npm run dev              # http://localhost:5173
```

`VITE_API_URL` can be a local backend (`http://localhost:3000`) or the deployed API. The deployed API only allows
the origin of the deployed frontend, so to use it from `http://localhost:5173` apply the infrastructure with
`-var cors_origin=http://localhost:5173` (see [`infra/README.md`](../infra/README.md)).

## Tests

```bash
npm test             # Jest
npm run test:cov     # with coverage, fails below 80%
```

Jest 29 with jsdom and `@vue/test-utils` (the Vue packages for Jest need version 29). `src/config.js` reads
`import.meta.env`, which only Vite understands, so the tests replace it with `test/config.js`. Only `main.js` and
`config.js` are left out of the coverage. The results are in the [root README](../README.md#test-coverage).

## Deploy

Static site in S3 behind CloudFront (HTTPS and security headers): https://d3onlj2r80st36.cloudfront.net

The infrastructure is created once with OpenTofu ([`infra/README.md`](../infra/README.md#frontend)). To publish a
new version, from the repository root and with an AWS session open:

```bash
VITE_API_URL=$(tofu -chdir=infra output -raw api_url) npm --prefix frontend run build
aws s3 sync frontend/dist s3://$(tofu -chdir=infra output -raw frontend_bucket) --delete
aws cloudfront create-invalidation --paths "/*" \
  --distribution-id $(tofu -chdir=infra output -raw frontend_distribution_id)
```

- The `VITE_*` values are written into the bundle at build time, so they must never include a private key: the
  gateway public key is meant for browsers. `VITE_GATEWAY_URL` and `VITE_GATEWAY_PUBLIC_KEY` come from `frontend/.env`.
- `VITE_API_URL` on the command line wins over `frontend/.env`, so the local value does not need to change.
- The deployed API only allows the origin of this site. To use it from `http://localhost:5173`, apply the
  infrastructure with `-var cors_origin=http://localhost:5173`.

## How it works

The whole flow is one Vuex store (`src/store/`) with four steps: `products`, `checkout`, `summary`, `result`.

| Folder | Role |
| --- | --- |
| `src/store/` | One store: state and mutations (`index.js`), saving the progress (`progress.js`), actions by area (`actions/`). |
| `src/api/` | Calls to the backend (`products.js`, `orders.js`) and to the payment gateway (`gateway.js`). |
| `src/utils/` | Pure functions: card checks (`card.js`), formatting (`format.js`) and form validation (`validation.js`). |
| `src/components/` | One component per step, and `OverlayPanel.vue` for the modal and the bottom sheet. |
| `src/styles/` | One CSS file per area. |
| `test/` | Jest tests, mirroring `src/`. |

- The card form is a modal and the summary is a bottom sheet over the same dark layer, with a short animation.
- The card is sent by the browser straight to the payment gateway, which returns a single-use token. Only the
  token is sent to our API. The card and the token are never saved in the browser storage.
- The progress (step, selection, delivery data, order and payment) is kept in `localStorage`, so a refresh
  resumes where the user was, including a payment that is still being processed.
- Known gap: a refresh while the payment request is still waiting for its response is not recovered yet.
