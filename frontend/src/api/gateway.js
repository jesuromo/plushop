import { GATEWAY_URL, GATEWAY_PUBLIC_KEY } from '../config';
import { send } from './http';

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

// The terms of the gateway that the customer must accept before paying.
export async function fetchAcceptance() {
  const body = await send(`${GATEWAY_URL}/merchants/${GATEWAY_PUBLIC_KEY}`).catch(() => {
    throw new Error('The payment gateway is not available. Please try again later.');
  });
  const terms = body.data.presigned_acceptance;
  return { acceptanceToken: terms.acceptance_token, acceptancePermalink: terms.permalink };
}
