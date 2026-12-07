<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useStore } from 'vuex';
import CheckoutForm from '../components/CheckoutForm.vue';
import OrderSummary from '../components/OrderSummary.vue';
import OverlayPanel from '../components/OverlayPanel.vue';
import PaymentResult from '../components/PaymentResult.vue';
import ProductList from '../components/ProductList.vue';

const store = useStore();
const route = useRoute();
const router = useRouter();
const overlayOpen = computed(() => ['checkout', 'summary'].includes(store.state.step));

// Escape closes the panel: the form is dropped, the summary goes back to the form.
const closeOverlay = () => (store.state.step === 'checkout' ? store.commit('reset') : store.dispatch('backToCheckout'));

// The address mirrors the state: /?transaction=<id> while the result is shown, / in any other step.
const showStepInAddress = () => {
  const transactionId = store.state.step === 'result' ? store.state.transaction?.id : undefined;
  if (route.query.transaction !== transactionId) {
    router.replace({ query: transactionId ? { transaction: transactionId } : {} });
  }
};

// The address is only followed once the page has read it, so a result link is not cleared before it is opened.
const started = ref(false);
watch(
  () => [store.state.step, store.state.transaction?.id],
  () => started.value && showStepInAddress(),
);

onMounted(async () => {
  store.dispatch('loadProducts');
  await router.isReady();
  const transactionId = route.query.transaction;
  if (typeof transactionId === 'string') await store.dispatch('loadTransaction', transactionId);
  else store.dispatch('resume');
  started.value = true;
  showStepInAddress();
});
</script>

<template>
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
