<script setup>
import { computed, onMounted } from 'vue';
import { useStore } from 'vuex';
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
    <p v-if="store.state.error" class="error" role="alert">{{ store.state.error }}</p>
    <ProductList v-if="store.state.step === 'products'" />
    <CheckoutForm v-else-if="store.state.step === 'checkout'" />
    <OrderSummary v-else-if="store.state.step === 'summary'" />
    <PaymentResult v-else-if="store.state.step === 'result'" />
  </main>
</template>
