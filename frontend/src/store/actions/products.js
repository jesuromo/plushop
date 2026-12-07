import { fetchProducts } from '../../api/products';

export default {
  async loadProducts({ commit }) {
    try {
      commit('PRODUCTS_LOADED', await fetchProducts());
    } catch (error) {
      commit('PRODUCTS_FAILED', error.message);
    }
  },
};
