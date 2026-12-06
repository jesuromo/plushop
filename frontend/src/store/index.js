import { createStore } from 'vuex';
import { initialProgress, loadProgress, saveProgress } from './progress';
import products from './actions/products';
import checkout from './actions/checkout';
import payment from './actions/payment';

export const store = createStore({
  // step: products -> checkout -> summary -> result
  state: () => ({
    ...loadProgress(),
    products: [],
    loading: false,
    error: null,
    cardToken: null, // single-use token of the card, only in memory
    stillProcessing: false,
  }),

  getters: {
    selectedProduct: (state) => state.products.find((product) => product.id === state.selection?.productId),
  },

  mutations: {
    patch: (state, changes) => Object.assign(state, changes),
    reset: (state) => Object.assign(state, initialProgress(), { error: null, cardToken: null, stillProcessing: false }),
  },

  actions: { ...products, ...checkout, ...payment },

  plugins: [saveProgress],
});
