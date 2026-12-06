import { createCustomer, createOrder } from '../../api/orders';
import { tokenizeCard } from '../../api/gateway';

export default {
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
      const cardToken = await tokenizeCard(card);
      const customer = await createCustomer({ name: form.name, email: form.email, phone: form.phone });
      const order = await createOrder({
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
};
