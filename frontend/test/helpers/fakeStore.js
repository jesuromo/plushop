import { createStore } from 'vuex';

export function fakeStore(state = {}) {
  const actions = {};
  [
    'loadProducts',
    'startCheckout',
    'backToCheckout',
    'cancelCheckout',
    'submitCheckout',
    'pay',
    'loadTransaction',
    'watchTransaction',
    'resume',
    'finish',
  ].forEach((name) => (actions[name] = jest.fn()));
  // Only for the tests, to put the store in a given state. The real store has no generic mutation.
  const mutations = { setState: (current, changes) => Object.assign(current, changes) };
  const store = createStore({
    state: () => ({
      step: 'products',
      selection: null,
      form: { name: '', email: '', phone: '', address: '', city: '' },
      order: null,
      transaction: null,
      paying: false,
      products: [],
      productsError: null,
      loading: false,
      error: null,
      cardToken: null,
      acceptance: null,
      stillProcessing: false,
      ...state,
    }),
    getters: {
      selectedProduct: (current) =>
        current.products.find((product) => product.id === current.selection?.productId),
    },
    mutations,
    actions,
  });
  return { store, actions, mutations };
}

export const money = (amountInCents) => ({ amountInCents, currency: 'COP' });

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
