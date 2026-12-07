import { tokenizeCard } from '../../src/api/gateway';
import { createCustomer, createOrder, createTransaction, fetchTransaction } from '../../src/api/orders';
import { fetchProducts } from '../../src/api/products';

const lastCall = () => {
  const [url, options] = fetch.mock.calls.at(-1);
  return { url, options, body: options.body ? JSON.parse(options.body) : undefined };
};

describe('API endpoints', () => {
  beforeEach(() => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: true, json: () => Promise.resolve({ data: { id: 'tok_1' } }) });
  });

  it('fetches the products', async () => {
    await fetchProducts();
    expect(lastCall().url).toBe('http://api.test/products');
  });

  it('creates a customer', async () => {
    await createCustomer({ name: 'A' });
    expect(lastCall()).toMatchObject({ url: 'http://api.test/customers', body: { name: 'A' } });
    expect(lastCall().options.method).toBe('POST');
  });

  it('creates an order', async () => {
    await createOrder({ customerId: 'c1' });
    expect(lastCall()).toMatchObject({ url: 'http://api.test/orders', body: { customerId: 'c1' } });
  });

  it('creates a transaction with the card token', async () => {
    await createTransaction('o1', 'tok_1');
    expect(lastCall()).toMatchObject({
      url: 'http://api.test/orders/o1/transactions',
      body: { cardToken: 'tok_1' },
    });
  });

  it('fetches a transaction', async () => {
    await fetchTransaction('t1');
    expect(lastCall().url).toBe('http://api.test/transactions/t1');
  });
});

describe('tokenizeCard', () => {
  const card = { number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', holder: 'Test Card' };

  it('sends the card to the gateway with the public key and returns the token', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: true, json: () => Promise.resolve({ data: { id: 'tok_1' } }) });
    await expect(tokenizeCard(card)).resolves.toBe('tok_1');
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('http://gateway.test/tokens/cards');
    expect(options.headers.Authorization).toBe('Bearer pub_test_key');
    expect(JSON.parse(options.body)).toEqual({
      number: '4242424242424242',
      cvc: '123',
      exp_month: '12',
      exp_year: '30',
      card_holder: 'Test Card',
    });
  });

  it('hides the detail of the gateway error', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: false, json: () => Promise.resolve({ error: 'secret detail' }) });
    await expect(tokenizeCard(card)).rejects.toThrow('The payment gateway did not accept the card');
  });
});
