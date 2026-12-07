<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import { formatMoney } from '../utils/format';

const store = useStore();
const nameOf = (productId) =>
  store.state.products.find((product) => product.id === productId)?.name ?? productId;
const acceptedTerms = ref(false);
const canPay = computed(() => acceptedTerms.value && !store.state.loading);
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

    <div v-if="store.state.cardToken && store.state.acceptance" class="terms">
      <label class="check">
        <input v-model="acceptedTerms" type="checkbox" />
        <span>
          I have read and accept the
          <a :href="store.state.acceptance.acceptancePermalink" target="_blank" rel="noopener noreferrer">
            terms and privacy policy</a
          >
          of the payment gateway
        </span>
      </label>
    </div>
    <p v-else-if="store.state.paying" class="muted">Checking the payment that was in progress...</p>
    <p v-else class="muted">For your safety the card is not kept. Enter it again to pay.</p>

    <div class="actions">
      <button
        type="button"
        class="secondary"
        :disabled="store.state.loading"
        @click="store.dispatch('backToCheckout')"
      >
        Edit
      </button>
      <button
        v-if="store.state.cardToken && store.state.acceptance"
        :disabled="!canPay"
        @click="store.dispatch('pay')"
      >
        {{ store.state.loading ? 'Paying...' : 'Pay now' }}
      </button>
    </div>
  </div>
</template>
