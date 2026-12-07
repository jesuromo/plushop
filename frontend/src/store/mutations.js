import { initialProgress } from './progress';

// Each mutation is one event of the shop, named after what happened. Only actions commit them:
// components dispatch actions and never commit.
export default {
  PRODUCTS_LOADED(state, products) {
    state.products = products;
    state.productsError = null;
  },
  PRODUCTS_FAILED(state, message) {
    state.productsError = message;
  },

  CHECKOUT_STARTED(state, selection) {
    state.selection = selection;
    state.step = 'checkout';
    state.error = null;
  },
  CHECKOUT_REOPENED(state) {
    state.step = 'checkout';
    state.error = null;
  },
  CHECKOUT_SUBMITTED(state, form) {
    state.form = form;
  },
  ORDER_CREATED(state, { order, cardToken }) {
    state.order = order;
    state.cardToken = cardToken;
    state.step = 'summary';
  },

  // A call to the API that the customer waits for (it disables the button and shows its error).
  REQUEST_STARTED(state) {
    state.loading = true;
    state.error = null;
  },
  REQUEST_FAILED(state, message) {
    state.error = message;
  },
  REQUEST_FINISHED(state) {
    state.loading = false;
  },

  // The card token can be used only once.
  CARD_TOKEN_USED(state) {
    state.cardToken = null;
  },
  TRANSACTION_RECEIVED(state, transaction) {
    state.transaction = transaction;
    state.step = 'result';
    state.stillProcessing = false;
  },
  TRANSACTION_UPDATED(state, transaction) {
    state.transaction = transaction;
  },
  POLLING_STARTED(state) {
    state.stillProcessing = false;
  },
  POLLING_FINISHED(state) {
    state.stillProcessing = state.transaction?.status === 'PENDING';
  },

  RESET(state) {
    Object.assign(state, initialProgress(), {
      error: null,
      cardToken: null,
      stillProcessing: false,
    });
  },
};
