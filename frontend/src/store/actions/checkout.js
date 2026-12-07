import { createCustomer, createOrder } from '../../api/orders';
import { tokenizeCard } from '../../api/gateway';

export default {
  startCheckout({ commit }, selection) {
    commit('CHECKOUT_STARTED', selection);
  },

  backToCheckout({ commit }) {
    commit('CHECKOUT_REOPENED');
  },

  cancelCheckout({ commit }) {
    commit('RESET');
  },

  // Tokenizes the card, creates the customer and the order, and moves on to the summary.
  async submitCheckout({ commit, state }, { card, form }) {
    commit('REQUEST_STARTED');
    commit('CHECKOUT_SUBMITTED', form);
    try {
      const cardToken = await tokenizeCard(card);
      const customer = await createCustomer({ name: form.name, email: form.email, phone: form.phone });
      const order = await createOrder({
        customerId: customer.id,
        items: [{ productId: state.selection.productId, quantity: state.selection.quantity }],
        delivery: { address: form.address, city: form.city },
      });
      commit('ORDER_CREATED', { order, cardToken });
    } catch (error) {
      commit('REQUEST_FAILED', error.message);
    } finally {
      commit('REQUEST_FINISHED');
    }
  },
};
