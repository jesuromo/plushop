jest.mock('../../src/api/products');
jest.mock('../../src/api/orders');
jest.mock('../../src/api/gateway');

const product = { id: 'p1', name: 'Dragon', stock: 3 };
const card = { number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', holder: 'Test Card' };
const form = { name: 'Ana', email: 'ana@test.com', phone: '3123332222', address: 'Street 1', city: 'Bogota' };
const pending = { id: 't1', status: 'PENDING' };
const acceptance = {
  acceptanceToken: 'acc_1',
  acceptancePermalink: 'https://gateway.test/terms.pdf',
};

// Puts the store in a given state without going through the actions.
const setState = (changes) => store.replaceState({ ...store.state, ...changes });

let store;
let products;
let orders;
let gateway;

// A fresh store (and a fresh polling flag) for every test.
beforeEach(() => {
  jest.resetModules();
  jest.useFakeTimers();
  localStorage.clear();
  products = require('../../src/api/products');
  orders = require('../../src/api/orders');
  gateway = require('../../src/api/gateway');
  ({ store } = require('../../src/store'));
});

afterEach(() => jest.useRealTimers());

describe('products', () => {
  it('loads the products', async () => {
    products.fetchProducts.mockResolvedValue([product]);
    await store.dispatch('loadProducts');
    expect(store.state.products).toEqual([product]);
    expect(store.state.productsError).toBeNull();
  });

  it('keeps the error of the products when loading fails', async () => {
    products.fetchProducts.mockRejectedValue(new Error('down'));
    await store.dispatch('loadProducts');
    expect(store.state.productsError).toBe('down');
    expect(store.state.error).toBeNull();
  });

  it('does not clear the error of another request when the products arrive', async () => {
    setState({ error: 'Transaction "x" was not found' });
    products.fetchProducts.mockResolvedValue([product]);
    await store.dispatch('loadProducts');
    expect(store.state.error).toBe('Transaction "x" was not found');
  });

  it('finds the selected product', () => {
    setState({ products: [product], selection: { productId: 'p1', quantity: 1 } });
    expect(store.getters.selectedProduct).toEqual(product);
  });
});

describe('checkout', () => {
  beforeEach(() => store.dispatch('startCheckout', { productId: 'p1', quantity: 2 }));

  it('opens the checkout with the selection', () => {
    expect(store.state.step).toBe('checkout');
    expect(store.state.selection).toEqual({ productId: 'p1', quantity: 2 });
  });

  it('tokenizes the card, gets the terms, creates customer and order, and goes to the summary', async () => {
    gateway.tokenizeCard.mockResolvedValue('tok_1');
    gateway.fetchAcceptance.mockResolvedValue(acceptance);
    orders.createCustomer.mockResolvedValue({ id: 'c1' });
    orders.createOrder.mockResolvedValue({ id: 'o1' });

    await store.dispatch('submitCheckout', { card, form });

    expect(orders.createCustomer).toHaveBeenCalledWith({
      name: 'Ana',
      email: 'ana@test.com',
      phone: '3123332222',
    });
    expect(orders.createOrder).toHaveBeenCalledWith({
      customerId: 'c1',
      items: [{ productId: 'p1', quantity: 2 }],
      delivery: { address: 'Street 1', city: 'Bogota' },
    });
    expect(store.state).toMatchObject({
      step: 'summary',
      cardToken: 'tok_1',
      acceptance,
      order: { id: 'o1' },
      loading: false,
    });
  });

  it('stays in the checkout and shows the error when something fails', async () => {
    gateway.tokenizeCard.mockRejectedValue(new Error('The payment gateway did not accept the card'));
    gateway.fetchAcceptance.mockResolvedValue(acceptance);
    await store.dispatch('submitCheckout', { card, form });
    expect(store.state).toMatchObject({ step: 'checkout', loading: false, form });
    expect(store.state.error).toBe('The payment gateway did not accept the card');
  });

  it('goes back to the checkout from the summary', () => {
    setState({ step: 'summary', error: 'old' });
    store.dispatch('backToCheckout');
    expect(store.state).toMatchObject({ step: 'checkout', error: null });
  });

  it('cancels the checkout and drops the progress', () => {
    store.dispatch('cancelCheckout');
    expect(store.state).toMatchObject({ step: 'products', selection: null });
  });
});

describe('payment', () => {
  beforeEach(() => setState({ step: 'summary', order: { id: 'o1' }, cardToken: 'tok_1', acceptance }));

  it('creates the transaction with the accepted terms, discards the tokens and watches until it is approved', async () => {
    orders.createTransaction.mockResolvedValue(pending);
    orders.fetchTransaction.mockResolvedValue({ id: 't1', status: 'APPROVED' });

    await store.dispatch('pay');
    expect(orders.createTransaction).toHaveBeenCalledWith('o1', {
      cardToken: 'tok_1',
      acceptanceToken: 'acc_1',
    });
    expect(store.state).toMatchObject({ step: 'result', cardToken: null, acceptance: null, loading: false });

    await jest.advanceTimersByTimeAsync(3000);
    expect(store.state.transaction.status).toBe('APPROVED');
    expect(store.state.stillProcessing).toBe(false);
  });

  it('marks the payment as on its way in the browser before the request is sent', async () => {
    let savedWhenSent;
    orders.createTransaction.mockImplementation(() => {
      savedWhenSent = JSON.parse(localStorage.getItem('plushop')).paying;
      return Promise.resolve(pending);
    });
    orders.fetchTransaction.mockResolvedValue({ id: 't1', status: 'APPROVED' });

    await store.dispatch('pay');

    expect(savedWhenSent).toBe(true);
    expect(store.state.paying).toBe(false);
    expect(JSON.parse(localStorage.getItem('plushop')).paying).toBe(false);
  });

  it('discards the token and shows the error when the payment cannot be created', async () => {
    orders.createTransaction.mockRejectedValue(new Error('Out of stock'));
    await store.dispatch('pay');
    expect(store.state).toMatchObject({
      step: 'summary',
      cardToken: null,
      acceptance: null,
      error: 'Out of stock',
    });
  });

  it('keeps trying when a check fails and gives up after a while', async () => {
    orders.createTransaction.mockResolvedValue(pending);
    orders.fetchTransaction.mockRejectedValue(new Error('network'));

    await store.dispatch('pay');
    await jest.advanceTimersByTimeAsync(10 * 3000);

    expect(orders.fetchTransaction).toHaveBeenCalledTimes(10);
    expect(store.state.stillProcessing).toBe(true);
  });

  it('does not start a second watcher while one is running', async () => {
    orders.createTransaction.mockResolvedValue(pending);
    orders.fetchTransaction.mockResolvedValue({ id: 't1', status: 'DECLINED' });
    await store.dispatch('pay');
    store.dispatch('watchTransaction');
    await jest.advanceTimersByTimeAsync(3000);
    expect(orders.fetchTransaction).toHaveBeenCalledTimes(1);
  });
});

describe('loadTransaction', () => {
  it('opens the result of a payment that already ended', async () => {
    orders.fetchTransaction.mockResolvedValue({ id: 't1', status: 'DECLINED' });
    await store.dispatch('loadTransaction', 't1');
    expect(orders.fetchTransaction).toHaveBeenCalledWith('t1');
    expect(store.state).toMatchObject({ step: 'result', loading: false, error: null });
    expect(store.state.transaction.status).toBe('DECLINED');
  });

  it('keeps asking every 3 seconds while the payment is pending', async () => {
    orders.fetchTransaction
      .mockResolvedValueOnce(pending)
      .mockResolvedValueOnce(pending)
      .mockResolvedValueOnce({ id: 't1', status: 'APPROVED' });
    await store.dispatch('loadTransaction', 't1');
    expect(store.state.transaction.status).toBe('PENDING');

    await jest.advanceTimersByTimeAsync(3000);
    expect(store.state.transaction.status).toBe('PENDING');
    await jest.advanceTimersByTimeAsync(3000);
    expect(store.state.transaction.status).toBe('APPROVED');
    expect(orders.fetchTransaction).toHaveBeenCalledTimes(3);
  });

  it('shows the error and keeps the step when the transaction cannot be read', async () => {
    orders.fetchTransaction.mockRejectedValue(new Error('Transaction "x" was not found'));
    await store.dispatch('loadTransaction', 'x');
    expect(store.state).toMatchObject({
      step: 'products',
      loading: false,
      error: 'Transaction "x" was not found',
    });
  });
});

describe('recoverPayment', () => {
  // The page was refreshed while the payment request was waiting: the marker and the order survived, the tokens did not.
  beforeEach(() => setState({ step: 'summary', order: { id: 'o1' }, paying: true }));

  it('opens the attempt that the order points to', async () => {
    orders.fetchOrder.mockResolvedValue({ id: 'o1', lastTransactionId: 't1' });
    orders.fetchTransaction.mockResolvedValue({ id: 't1', status: 'APPROVED' });

    store.dispatch('resume');
    await jest.advanceTimersByTimeAsync(0);

    expect(orders.fetchOrder).toHaveBeenCalledWith('o1');
    expect(orders.fetchTransaction).toHaveBeenCalledWith('t1');
    expect(store.state).toMatchObject({ step: 'result', paying: false, loading: false });
  });

  it('reads the order again in case the request had not reached the API yet', async () => {
    orders.fetchOrder
      .mockResolvedValueOnce({ id: 'o1' })
      .mockResolvedValueOnce({ id: 'o1', lastTransactionId: 't1' });
    orders.fetchTransaction.mockResolvedValue({ id: 't1', status: 'DECLINED' });

    store.dispatch('resume');
    await jest.advanceTimersByTimeAsync(3000);

    expect(orders.fetchOrder).toHaveBeenCalledTimes(2);
    expect(store.state).toMatchObject({ step: 'result', paying: false });
  });

  it('stays in the summary when the order has no attempt', async () => {
    orders.fetchOrder.mockResolvedValue({ id: 'o1' });

    store.dispatch('resume');
    await jest.advanceTimersByTimeAsync(3000);

    expect(orders.fetchOrder).toHaveBeenCalledTimes(2);
    expect(orders.fetchTransaction).not.toHaveBeenCalled();
    expect(store.state).toMatchObject({ step: 'summary', paying: false, loading: false });
  });

  it('shows the error when the order cannot be read', async () => {
    orders.fetchOrder.mockRejectedValue(new Error('The server did not answer'));

    await store.dispatch('recoverPayment');

    expect(store.state).toMatchObject({ step: 'summary', paying: false, error: 'The server did not answer' });
  });
});

describe('resume and finish', () => {
  it('resumes the watch after a refresh with a pending payment', async () => {
    setState({ step: 'result', transaction: pending });
    orders.fetchTransaction.mockResolvedValue({ id: 't1', status: 'APPROVED' });
    store.dispatch('resume');
    await jest.advanceTimersByTimeAsync(3000);
    expect(store.state.transaction.status).toBe('APPROVED');
  });

  it('does nothing when there is no pending payment', async () => {
    store.dispatch('resume');
    await jest.advanceTimersByTimeAsync(3000);
    expect(orders.fetchTransaction).not.toHaveBeenCalled();
  });

  it('starts again and reloads the products', async () => {
    products.fetchProducts.mockResolvedValue([product]);
    setState({ step: 'result', transaction: { id: 't1', status: 'APPROVED' }, cardToken: 'tok' });
    await store.dispatch('finish');
    expect(store.state).toMatchObject({ step: 'products', transaction: null, order: null, cardToken: null });
    expect(products.fetchProducts).toHaveBeenCalled();
  });

  it('saves the progress in the browser', () => {
    store.dispatch('startCheckout', { productId: 'p1', quantity: 1 });
    expect(JSON.parse(localStorage.getItem('plushop')).step).toBe('checkout');
  });
});
