import { fetchProducts } from '../../api/products';

export default {
  async loadProducts({ commit }) {
    try {
      commit('patch', { products: await fetchProducts(), error: null });
    } catch (error) {
      commit('patch', { error: error.message });
    }
  },
};
