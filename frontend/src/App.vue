<script setup>
import { computed, onMounted } from 'vue';
import { useStore } from 'vuex';
import OverlayPanel from './components/OverlayPanel.vue';
import CheckoutForm from './components/CheckoutForm.vue';
import OrderSummary from './components/OrderSummary.vue';
import PaymentResult from './components/PaymentResult.vue';
import ProductList from './components/ProductList.vue';

const store = useStore();
const steps = [
  { id: 'products', label: 'Products' },
  { id: 'checkout', label: 'Payment' },
  { id: 'summary', label: 'Summary' },
  { id: 'result', label: 'Result' },
];
const overlayOpen = computed(() => ['checkout', 'summary'].includes(store.state.step));

// Escape closes the panel: the form is dropped, the summary goes back to the form.
const closeOverlay = () => (store.state.step === 'checkout' ? store.commit('reset') : store.dispatch('backToCheckout'));
const current = computed(() => steps.findIndex((step) => step.id === store.state.step));

onMounted(() => {
  store.dispatch('loadProducts');
  store.dispatch('resume');
});
</script>

<template>
  <header class="header">
    <h1>Plushop</h1>
    <ol class="steps">
      <li v-for="(step, index) in steps" :key="step.id" :class="{ active: index === current, done: index < current }">
        {{ step.label }}
      </li>
    </ol>
  </header>

  <main class="main">
    <p v-if="store.state.error && !overlayOpen" class="error" role="alert">{{ store.state.error }}</p>
    <PaymentResult v-if="store.state.step === 'result'" />
    <ProductList v-else />
    <OverlayPanel
      v-if="overlayOpen"
      :position="store.state.step === 'summary' ? 'bottom' : 'center'"
      @close="closeOverlay"
    >
      <CheckoutForm v-if="store.state.step === 'checkout'" />
      <OrderSummary v-else />
    </OverlayPanel>
  </main>
</template>
