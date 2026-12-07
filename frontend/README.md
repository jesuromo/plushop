# Frontend

Vue 3 + Vuex 4, built with Vite. Plain JavaScript, no UI library. Vue Router 4 is used only for the address of the
result page (`/?transaction=<id>`).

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
`import.meta.env`, which only Vite understands, so the tests replace it with `test/config.js`. Only `main.js`, `router.js`
and `config.js` are left out of the coverage. The results are in the [root README](../README.md#test-coverage).

## Deploy

Static site in S3 behind CloudFront (HTTPS and security headers): https://d3onlj2r80st36.cloudfront.net

The infrastructure, the commands to publish a new version and the notes about the `VITE_*` values and the API
`cors_origin` are in [`infra/README.md`](../infra/README.md#frontend).

## How it works

The whole flow is one Vuex store (`src/store/`) with four steps: `products`, `checkout`, `summary`, `result`. It has
no modules on purpose: the flow is small and linear, and one place for the state makes it easy to follow and to
save in `localStorage`.

| Folder | Role |
| --- | --- |
| `src/store/` | One store: state (`index.js`), mutations named after events (`mutations.js`), saving the progress (`progress.js`), actions by area (`actions/`). Components only dispatch actions. |
| `src/api/` | Calls to the backend (`products.js`, `orders.js`) and to the payment gateway (`gateway.js`). |
| `src/utils/` | Pure functions: card checks (`card.js`), formatting (`format.js`) and form validation (`validation.js`). |
| `src/pages/` | `ShopPage.vue`, the only page: it shows the step of the flow and keeps the address in sync. |
| `src/components/` | One component per step, and `OverlayPanel.vue` for the modal and the bottom sheet. |
| `src/styles/` | One CSS file per area. |
| `test/` | Jest tests, mirroring `src/`. |

- The result of a payment has its own address, `/?transaction=<id>` (a query string on the same path, so the static
  hosting needs no special rule). The page reads the transaction from the API; while it is `PENDING` the API asks the
  payment gateway and the page asks again every 3 seconds, up to 10 times, and then offers "Check again". The address
  follows the state: it is written when the result appears and cleared when the user goes back to the products.
- The card form is a modal and the summary is a bottom sheet over the same dark layer, with a short animation.
- The card is sent by the browser straight to the payment gateway, which returns a single-use token. Only the
  token is sent to our API. The card and the token are never saved in the browser storage.
- Before paying, the summary shows the terms of the gateway (a link read from the gateway with the public key).
  They must be accepted; their single-use token goes to the API with the payment.
- The progress (step, selection, delivery data, order and payment) is kept in `localStorage`, so a refresh
  resumes where the user was, including a payment that is still being processed.
- **Refresh during the payment request.**
  1. Before sending `POST /orders/:id/transactions`, the store saves a `paying` marker.
  2. On start, if the marker is there, it reads `GET /orders/:id` (twice, 3 s apart, in case the request had not
     arrived yet).
  3. The API writes `lastTransactionId` on the order before calling the gateway, so it leads to the result page.

  While the request is on its way the browser also warns before leaving the page (`beforeunload`; some mobile
  browsers skip it).
