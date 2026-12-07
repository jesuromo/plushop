import { initialProgress } from './progress';

// Each mutation is one event of the shop, named after what happened.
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
  ORDER_CREATED(state, { order, cardToken, acceptance }) {
    state.order = order;
    state.cardToken = cardToken;
    state.acceptance = acceptance;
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

  // Saved in the browser before the payment request is sent, so a refresh knows it was on its way.
  PAYMENT_STARTED(state) {
    state.paying = true;
  },
  // The card token and the acceptance token can be used only once.
  PAYMENT_REQUEST_ENDED(state) {
    state.paying = false;
    state.cardToken = null;
    state.acceptance = null;
  },
  TRANSACTION_RECEIVED(state, transaction) {
    state.transaction = transaction;
    state.step = 'result';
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
      acceptance: null,
      stillProcessing: false,
    });
  },
};
