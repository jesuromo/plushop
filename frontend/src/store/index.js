import { createStore } from 'vuex';
import { loadProgress, saveProgress } from './progress';
import mutations from './mutations';
import products from './actions/products';
import checkout from './actions/checkout';
import payment from './actions/payment';

export const store = createStore({
  // step: products -> checkout -> summary -> result
  state: () => ({
    ...loadProgress(),
    products: [],
    productsError: null,
    loading: false,
    error: null,
    cardToken: null, // single-use token of the card, only in memory
    acceptance: null, // single-use token and link of the gateway terms, only in memory
    stillProcessing: false,
  }),

  getters: {
    selectedProduct: (state) => state.products.find((product) => product.id === state.selection?.productId),
  },

  mutations,

  actions: { ...products, ...checkout, ...payment },

  plugins: [saveProgress],
});
