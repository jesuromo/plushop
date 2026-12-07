import { send } from '../../src/api/http';

const respond = (ok, body) => ({
  ok,
  json: () => (body === undefined ? Promise.reject(new Error('no json')) : Promise.resolve(body)),
});

describe('send', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  it('returns the JSON body and sends the JSON header with a body', async () => {
    fetch.mockResolvedValue(respond(true, { id: 1 }));
    const options = { method: 'POST', headers: { Authorization: 'Bearer k' }, body: '{}' };
    await expect(send('http://x/y', options)).resolves.toEqual({ id: 1 });
    expect(fetch).toHaveBeenCalledWith('http://x/y', {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer k' },
      signal: expect.any(AbortSignal),
    });
  });

  it('sends a GET without the JSON header, so the browser does not need a CORS preflight', async () => {
    fetch.mockResolvedValue(respond(true, []));
    await send('http://x/y');
    expect(fetch.mock.calls[0][1].headers).toBeUndefined();
  });

  it('gives up after 30 seconds without an answer', async () => {
    jest.useFakeTimers();
    // A fetch that only ends when it is aborted, like a request that hangs.
    fetch.mockImplementation(
      (_, { signal }) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () => reject(new Error('aborted'))),
        ),
    );
    const request = send('http://x/y');
    jest.advanceTimersByTime(30000);
    await expect(request).rejects.toThrow('The server did not answer');
    jest.useRealTimers();
  });

  it('explains a request that got no answer (network down or timeout)', async () => {
    fetch.mockRejectedValue(new DOMException('The operation timed out', 'TimeoutError'));
    await expect(send('http://x/y')).rejects.toThrow('The server did not answer');
  });

  it('throws the message of the API', async () => {
    fetch.mockResolvedValue(respond(false, { message: 'Out of stock' }));
    await expect(send('http://x/y')).rejects.toThrow('Out of stock');
  });

  it('joins a list of messages', async () => {
    fetch.mockResolvedValue(respond(false, { message: ['a is wrong', 'b is wrong'] }));
    await expect(send('http://x/y')).rejects.toThrow('a is wrong, b is wrong');
  });

  it('uses a generic message when the body is not JSON', async () => {
    fetch.mockResolvedValue(respond(false));
    await expect(send('http://x/y')).rejects.toThrow('The request failed');
  });
});
