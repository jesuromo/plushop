<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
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
const closeOverlay = () =>
  store.dispatch(store.state.step === 'checkout' ? 'cancelCheckout' : 'backToCheckout');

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

// While the payment request is on its way (the card token is only in memory, so after a refresh it is gone), the
// browser asks before the page is closed or refreshed.
const paymentOnItsWay = computed(() => store.state.paying && Boolean(store.state.cardToken));
const askBeforeLeaving = (event) => {
  event.preventDefault();
  event.returnValue = '';
};
watch(
  paymentOnItsWay,
  (onItsWay) => {
    if (onItsWay) window.addEventListener('beforeunload', askBeforeLeaving);
    else window.removeEventListener('beforeunload', askBeforeLeaving);
  },
  { immediate: true },
);
onUnmounted(() => window.removeEventListener('beforeunload', askBeforeLeaving));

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
