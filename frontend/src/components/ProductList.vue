<script setup>
import { reactive } from 'vue';
import { useStore } from 'vuex';
import { formatMoney } from '../utils/format';
import { isValidQuantity } from '../utils/validation';

const store = useStore();
const quantities = reactive({});
const brokenImages = reactive({});
const quantityOf = (product) => quantities[product.id] ?? 1;

const buy = (product) =>
  store.dispatch('startCheckout', { productId: product.id, quantity: quantityOf(product) });
</script>

<template>
  <section>
    <h2>Choose your plush</h2>
    <p v-if="store.state.productsError" class="error" role="alert">{{ store.state.productsError }}</p>
    <p v-else-if="!store.state.products.length">Loading products...</p>
    <div class="grid">
      <article v-for="product in store.state.products" :key="product.id" class="card">
        <div class="image">
          <img
            v-if="product.imageUrl && !brokenImages[product.id]"
            :src="product.imageUrl"
            :alt="product.name"
            loading="lazy"
            referrerpolicy="no-referrer"
            @error="brokenImages[product.id] = true"
          />
          <template v-else>{{ product.name.charAt(0) }}</template>
        </div>
        <h3>{{ product.name }}</h3>
        <p>{{ product.description }}</p>
        <p class="price">{{ formatMoney(product.price) }}</p>
        <p :class="product.stock > 0 ? 'stock' : 'stock out'">
          {{ product.stock > 0 ? `${product.stock} in stock` : 'Out of stock' }}
        </p>
        <label v-if="product.stock > 0">
          Quantity
          <input
            v-model.number="quantities[product.id]"
            type="number"
            min="1"
            step="1"
            :max="product.stock"
            :placeholder="1"
          />
        </label>
        <button :disabled="!isValidQuantity(quantityOf(product), product.stock)" @click="buy(product)">
          Pay with credit card
        </button>
      </article>
    </div>
  </section>
</template>
