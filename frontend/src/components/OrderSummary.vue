<script setup>
import { useStore } from 'vuex';
import { formatMoney } from '../utils/format';

const store = useStore();
const nameOf = (productId) =>
  store.state.products.find((product) => product.id === productId)?.name ?? productId;
</script>

<template>
  <div class="summary">
    <h2>Summary</h2>

    <ul class="lines">
      <li v-for="item in store.state.order.items" :key="item.productId">
        <span>{{ item.quantity }} x {{ nameOf(item.productId) }}</span>
        <span>{{ formatMoney(item.unitPrice) }} each</span>
      </li>
    </ul>

    <dl class="totals">
      <div>
        <dt>Products</dt>
        <dd>{{ formatMoney(store.state.order.pricing.basePrice) }}</dd>
      </div>
      <div>
        <dt>Service fee</dt>
        <dd>{{ formatMoney(store.state.order.pricing.serviceFee) }}</dd>
      </div>
      <div>
        <dt>Delivery fee</dt>
        <dd>{{ formatMoney(store.state.order.pricing.deliveryFee) }}</dd>
      </div>
      <div class="total">
        <dt>Total</dt>
        <dd>{{ formatMoney(store.state.order.pricing.total) }}</dd>
      </div>
    </dl>

    <p class="muted">
      Delivery to {{ store.state.order.delivery.address }}, {{ store.state.order.delivery.city }}
    </p>

    <p v-if="!store.state.cardToken" class="muted">
      For your safety the card is not kept. Enter it again to pay.
    </p>

    <div class="actions">
      <button type="button" class="secondary" @click="store.dispatch('backToCheckout')">Edit</button>
      <button v-if="store.state.cardToken" :disabled="store.state.loading" @click="store.dispatch('pay')">
        {{ store.state.loading ? 'Paying...' : 'Pay now' }}
      </button>
    </div>
  </div>
</template>
