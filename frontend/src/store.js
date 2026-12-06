import { createStore } from 'vuex';
import * as api from './api';

const STORAGE_KEY = 'plushop';
const POLL_EVERY_MS = 2000;
const MAX_POLLS = 30;

const emptyForm = () => ({ name: '', email: '', phone: '', address: '', city: '' });

// What survives a page refresh. The card is never part of it, and neither is its token.
const initialProgress = () => ({ step: 'products', selection: null, form: emptyForm(), order: null, transaction: null });

function loadProgress() {
  try {
    return { ...initialProgress(), ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return initialProgress();
  }
}

const saveProgress = (store) =>
  store.subscribe((_, { step, selection, form, order, transaction }) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ step, selection, form, order, transaction })),
  );

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let polling = false;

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

  actions: {
    async loadProducts({ commit }) {
      try {
        commit('patch', { products: await api.fetchProducts(), error: null });
      } catch (error) {
        commit('patch', { error: error.message });
      }
    },

    startCheckout({ commit }, selection) {
      commit('patch', { selection, step: 'checkout', error: null });
    },

    backToCheckout({ commit }) {
      commit('patch', { step: 'checkout', error: null });
    },

    // Tokenizes the card, creates the customer and the order, and moves on to the summary.
    async submitCheckout({ commit, state }, { card, form }) {
      commit('patch', { loading: true, error: null, form });
      try {
        const cardToken = await api.tokenizeCard(card);
        const customer = await api.createCustomer({ name: form.name, email: form.email, phone: form.phone });
        const order = await api.createOrder({
          customerId: customer.id,
          items: [{ productId: state.selection.productId, quantity: state.selection.quantity }],
          delivery: { address: form.address, city: form.city },
        });
        commit('patch', { cardToken, order, step: 'summary' });
      } catch (error) {
        commit('patch', { error: error.message });
      } finally {
        commit('patch', { loading: false });
      }
    },

    async pay({ commit, dispatch, state }) {
      commit('patch', { loading: true, error: null });
      try {
        const transaction = await api.createTransaction(state.order.id, state.cardToken);
        commit('patch', { transaction, step: 'result', stillProcessing: false });
        dispatch('watchTransaction');
      } catch (error) {
        commit('patch', { error: error.message });
      } finally {
        // The token can be used once, so a new one is needed for any other attempt.
        commit('patch', { loading: false, cardToken: null });
      }
    },

    // Asks for the payment until it is no longer pending. The result completes when it is read.
    async watchTransaction({ commit, state }) {
      if (polling) return;
      polling = true;
      commit('patch', { stillProcessing: false });
      for (let attempt = 0; attempt < MAX_POLLS && state.transaction?.status === 'PENDING'; attempt++) {
        await wait(POLL_EVERY_MS);
        try {
          commit('patch', { transaction: await api.fetchTransaction(state.transaction.id) });
        } catch {
          // A failed check is not the end of the payment: try again.
        }
      }
      polling = false;
      commit('patch', { stillProcessing: state.transaction?.status === 'PENDING' });
    },

    // After a refresh in the middle of a payment.
    resume({ dispatch, state }) {
      if (state.step === 'result' && state.transaction?.status === 'PENDING') dispatch('watchTransaction');
    },

    finish({ commit, dispatch }) {
      commit('reset');
      dispatch('loadProducts');
    },
  },

  plugins: [saveProgress],
});
