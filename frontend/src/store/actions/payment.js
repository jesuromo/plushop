import { createTransaction, fetchOrder, fetchTransaction } from '../../api/orders';

const POLL_EVERY_MS = 3000;
const MAX_POLLS = 10;
const RECOVERY_READS = 2;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let polling = false;

export default {
  async pay({ commit, dispatch, state }) {
    commit('REQUEST_STARTED');
    commit('PAYMENT_STARTED');
    try {
      const transaction = await createTransaction(state.order.id, {
        cardToken: state.cardToken,
        acceptanceToken: state.acceptance.acceptanceToken,
      });
      commit('TRANSACTION_RECEIVED', transaction);
      dispatch('watchTransaction');
    } catch (error) {
      commit('REQUEST_FAILED', error.message);
    } finally {
      commit('PAYMENT_REQUEST_ENDED');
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
    if (state.paying && state.order) dispatch('recoverPayment');
    else if (state.step === 'result' && state.transaction?.status === 'PENDING') dispatch('watchTransaction');
  },

  // The page was refreshed while the payment request was waiting, so its answer (the transaction) was lost.
  // The API saves the attempt on the order before it calls the gateway: the order says which transaction it was.
  // It is read twice, in case the request had not reached the API yet when the page was refreshed.
  async recoverPayment({ commit, dispatch, state }) {
    commit('REQUEST_STARTED');
    try {
      for (let read = 1; read <= RECOVERY_READS; read++) {
        const { lastTransactionId } = await fetchOrder(state.order.id);
        if (lastTransactionId) {
          await dispatch('loadTransaction', lastTransactionId);
          break;
        }
        if (read < RECOVERY_READS) await wait(POLL_EVERY_MS);
      }
    } catch (error) {
      commit('REQUEST_FAILED', error.message);
    } finally {
      // Without an attempt the order is still payable: the summary asks for the card again.
      commit('PAYMENT_REQUEST_ENDED');
      commit('REQUEST_FINISHED');
    }
  },

  finish({ commit, dispatch }) {
    commit('RESET');
    dispatch('loadProducts');
  },
};
