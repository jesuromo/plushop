import { createStore } from 'vuex';
import checkoutActions from '../../src/store/actions/checkout';
import paymentActions from '../../src/store/actions/payment';
import productActions from '../../src/store/actions/products';
import { initialProgress } from '../../src/store/progress';

// A store with the real state shape and a spy for every real action, so components can be tested alone.
export function fakeStore(state = {}) {
  const actions = Object.fromEntries(
    Object.keys({ ...productActions, ...checkoutActions, ...paymentActions }).map((name) => [
      name,
      jest.fn(),
    ]),
  );
  const store = createStore({
    state: () => ({
      ...initialProgress(),
      products: [],
      productsError: null,
      loading: false,
      error: null,
      cardToken: null,
      acceptance: null,
      stillProcessing: false,
      ...state,
    }),
    // Same as the real getter in src/store/index.js, which is not exported.
    getters: {
      selectedProduct: (current) =>
        current.products.find((product) => product.id === current.selection?.productId),
    },
    // Only for the tests, to put the store in a given state. The real store has no generic mutation.
    mutations: { setState: (current, changes) => Object.assign(current, changes) },
    actions,
  });
  return { store, actions };
}

export const money = (amountInCents) => ({ amountInCents, currency: 'COP' });

export const transaction = (status, extra = {}) => ({ id: 't1', status, amount: money(3), ...extra });

export const products = [
  {
    id: 'p1',
    name: 'Dragon',
    description: 'Green',
    price: money(11200000),
    stock: 3,
    imageUrl: 'https://img.test/dragon.jpg',
  },
  { id: 'p2', name: 'Panda', description: 'Round', price: money(9900000), stock: 0 },
];

export const order = {
  id: 'o1',
  items: [
    { productId: 'p1', quantity: 2, unitPrice: money(11200000) },
    { productId: 'unknown', quantity: 1, unitPrice: money(100000) },
  ],
  pricing: {
    basePrice: money(22500000),
    serviceFee: money(300000),
    deliveryFee: money(1000000),
    total: money(23800000),
  },
  delivery: { address: 'Street 1', city: 'Bogota' },
};
