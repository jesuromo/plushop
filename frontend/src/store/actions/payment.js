import { createTransaction, fetchTransaction } from '../../api/orders';

const POLL_EVERY_MS = 3000;
const MAX_POLLS = 10;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let polling = false;

export default {
  async pay({ commit, dispatch, state }) {
    commit('patch', { loading: true, error: null });
    try {
      const transaction = await createTransaction(state.order.id, state.cardToken);
      commit('patch', { transaction, step: 'result', stillProcessing: false });
      dispatch('watchTransaction');
    } catch (error) {
      commit('patch', { error: error.message });
    } finally {
      // The token can be used once, so a new one is needed for any other attempt.
      commit('patch', { loading: false, cardToken: null });
    }
  },

  // Opens the result of a payment from its id (the address /?transaction=<id>).
  async loadTransaction({ commit, dispatch }, transactionId) {
    commit('patch', { loading: true, error: null });
    try {
      const transaction = await fetchTransaction(transactionId);
      commit('patch', { transaction, step: 'result', stillProcessing: false });
      dispatch('watchTransaction');
    } catch (error) {
      commit('patch', { error: error.message });
    } finally {
      commit('patch', { loading: false });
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
        commit('patch', { transaction: await fetchTransaction(state.transaction.id) });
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
};
