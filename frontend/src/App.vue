<script setup>
import { computed } from 'vue';
import { RouterView } from 'vue-router';
import { useStore } from 'vuex';

const store = useStore();
const steps = [
  { id: 'products', label: 'Products' },
  { id: 'checkout', label: 'Payment' },
  { id: 'summary', label: 'Summary' },
  { id: 'result', label: 'Result' },
];
const current = computed(() => steps.findIndex((step) => step.id === store.state.step));
</script>

<template>
  <header class="header">
    <h1>Plushop</h1>
    <ol class="steps">
      <li
        v-for="(step, index) in steps"
        :key="step.id"
        :class="{ active: index === current, done: index < current }"
      >
        {{ step.label }}
      </li>
    </ol>
  </header>

  <RouterView />
</template>
