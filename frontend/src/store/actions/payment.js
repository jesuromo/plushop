import { createTransaction, fetchTransaction } from '../../api/orders';

const POLL_EVERY_MS = 3000;
const MAX_POLLS = 10;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let polling = false;

export default {
  async pay({ commit, dispatch, state }) {
    commit('REQUEST_STARTED');
    try {
      const transaction = await createTransaction(state.order.id, state.cardToken);
      commit('TRANSACTION_RECEIVED', transaction);
      dispatch('watchTransaction');
    } catch (error) {
      commit('REQUEST_FAILED', error.message);
    } finally {
      // The token can be used once, so a new one is needed for any other attempt.
      commit('CARD_TOKEN_USED');
      commit('REQUEST_FINISHED');
    }
  },

  // Opens the result of a payment from its id (the address /?transaction=<id>).
  async loadTransaction({ commit, dispatch }, transactionId) {
    commit('REQUEST_STARTED');
    try {
      commit('TRANSACTION_RECEIVED', await fetchTransaction(transactionId));
      dispatch('watchTransaction');
    } catch (error) {
      commit('REQUEST_FAILED', error.message);
    } finally {
      commit('REQUEST_FINISHED');
    }
  },

  // Asks for the payment until it is no longer pending. The result completes when it is read.
  async watchTransaction({ commit, state }) {
    if (polling) return;
    polling = true;
    commit('POLLING_STARTED');
    for (let attempt = 0; attempt < MAX_POLLS && state.transaction?.status === 'PENDING'; attempt++) {
      await wait(POLL_EVERY_MS);
      try {
        commit('TRANSACTION_UPDATED', await fetchTransaction(state.transaction.id));
      } catch {
        // A failed check is not the end of the payment: try again.
      }
    }
    polling = false;
    commit('POLLING_FINISHED');
  },

  // After a refresh in the middle of a payment.
  resume({ dispatch, state }) {
    if (state.step === 'result' && state.transaction?.status === 'PENDING') dispatch('watchTransaction');
  },

  finish({ commit, dispatch }) {
    commit('RESET');
    dispatch('loadProducts');
  },
};
