import { send } from '../../src/api/http';

const respond = (ok, body) => ({ ok, json: () => (body === undefined ? Promise.reject(new Error('no json')) : Promise.resolve(body)) });

describe('send', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  it('returns the JSON body and sends the JSON header', async () => {
    fetch.mockResolvedValue(respond(true, { id: 1 }));
    await expect(send('http://x/y', { method: 'POST', headers: { Authorization: 'Bearer k' } })).resolves.toEqual({ id: 1 });
    expect(fetch).toHaveBeenCalledWith('http://x/y', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer k' },
    });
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
