<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { formatMoney } from '../utils/format';

const store = useStore();
const transaction = computed(() => store.state.transaction);

const messages = {
  APPROVED: { title: 'Payment approved', text: 'Thank you! Your order is paid and on its way.', css: 'ok' },
  DECLINED: {
    title: 'Payment declined',
    text: 'Your card was declined. You can try again with another card.',
    css: 'bad',
  },
  ERROR: {
    title: 'Payment failed',
    text: 'Something went wrong with the payment. Please try again.',
    css: 'bad',
  },
};
const message = computed(() => messages[transaction.value.status]);
</script>

<template>
  <section class="panel center">
    <template v-if="message">
      <h2 :class="message.css">{{ message.title }}</h2>
      <p>{{ message.text }}</p>
    </template>
    <template v-else>
      <h2>Processing your payment...</h2>
      <p v-if="!store.state.stillProcessing">This usually takes a few seconds.</p>
      <template v-else>
        <p>It is taking longer than usual. You can check again.</p>
        <button type="button" @click="store.dispatch('watchTransaction')">Check again</button>
      </template>
    </template>

    <p class="muted">
      Reference {{ transaction.id }}<br />
      Amount {{ formatMoney(transaction.amount) }}
    </p>

    <button v-if="message" type="button" @click="store.dispatch('finish')">Back to products</button>
  </section>
</template>
