// The API Gateway gives up at 30 s, so a request still open after that will never be answered.
const TIMEOUT_MS = 30000;

// Sends a request and returns its JSON. A failed request becomes an Error with the message of the API.
export async function send(url, options = {}) {
  const headers = options.body ? { 'Content-Type': 'application/json', ...options.headers } : options.headers;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...options, headers, signal: controller.signal }).catch(() => {
      throw new Error('The server did not answer. Check your connection and try again.');
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const message = body && body.message ? body.message : 'The request failed';
      throw new Error(Array.isArray(message) ? message.join(', ') : message);
    }
    return body;
  } finally {
    clearTimeout(timer);
  }
}
