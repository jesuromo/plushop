import { API_URL, GATEWAY_URL, GATEWAY_PUBLIC_KEY } from './config';

// Sends a request and returns its JSON. A failed request becomes an Error with the message of the API.
async function send(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body && body.message ? body.message : 'The request failed';
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }
  return body;
}

const post = (path, body) => send(`${API_URL}${path}`, { method: 'POST', body: JSON.stringify(body) });

export const fetchProducts = () => send(`${API_URL}/products`);
export const createCustomer = (customer) => post('/customers', customer);
export const createOrder = (order) => post('/orders', order);
export const createTransaction = (orderId, cardToken) => post(`/orders/${orderId}/transactions`, { cardToken });
export const fetchTransaction = (transactionId) => send(`${API_URL}/transactions/${transactionId}`);

// The card goes straight from the browser to the payment gateway. Our API only ever sees the token.
export async function tokenizeCard({ number, expiry, cvc, holder }) {
  const [month, year] = expiry.split('/');
  const body = await send(`${GATEWAY_URL}/tokens/cards`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${GATEWAY_PUBLIC_KEY}` },
    body: JSON.stringify({
      number: number.replace(/\D/g, ''),
      cvc,
      exp_month: month,
      exp_year: year,
      card_holder: holder,
    }),
  }).catch(() => {
    throw new Error('The payment gateway did not accept the card');
  });
  return body.data.id;
}
