# Frontend

Vue 3 + Vuex 4, built with Vite. Plain JavaScript, no router and no UI library.

## Run locally

```bash
cp .env.example .env     # fill in the API URL and the gateway sandbox settings
npm install
npm run dev              # http://localhost:5173
```

`VITE_API_URL` can be the deployed API or a local backend (`http://localhost:3000`). Both allow the origin
`http://localhost:5173`.

## How it works

The whole flow is one Vuex store (`src/store.js`) with four steps: `products`, `checkout`, `summary`, `result`.

| File | Role |
| --- | --- |
| `src/store.js` | State, actions and persistence of the progress. |
| `src/api.js` | Calls to the backend and to the payment gateway. |
| `src/card.js` | Card number check, brand detection and formatting. |
| `src/components/` | One component per step. |

- The card is sent by the browser straight to the payment gateway, which returns a single-use token. Only the
  token is sent to our API. The card and the token are never saved in the browser storage.
- The progress (step, selection, delivery data, order and payment) is kept in `localStorage`, so a refresh
  resumes where the user was, including a payment that is still being processed.
- Tests for the frontend are pending.
