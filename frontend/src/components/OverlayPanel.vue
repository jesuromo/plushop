<script setup>
import { onUnmounted } from 'vue';
import { useStore } from 'vuex';

// A panel over the page with a dark layer behind it. "center" is a modal, "bottom" is a bottom sheet.
// The layer stays while the position changes, only the panel is replaced (and animated).
defineProps({ position: { type: String, default: 'center' } });
const emit = defineEmits(['close']);

const store = useStore();

// The panel takes the keyboard focus (so Escape works) and gives it back to the button that opened it.
const opener = document.activeElement;
const focusPanel = (element) => element?.focus();
onUnmounted(() => opener?.focus());
</script>

<template>
  <div class="layer" :class="position">
    <div
      :key="position"
      :ref="focusPanel"
      class="overlay"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      @keydown.esc="emit('close')"
    >
      <p v-if="store.state.error" class="error" role="alert">{{ store.state.error }}</p>
      <slot />
    </div>
  </div>
</template>
