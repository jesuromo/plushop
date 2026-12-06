
// Sends a request and returns its JSON. A failed request becomes an Error with the message of the API.
export async function send(url, options = {}) {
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
