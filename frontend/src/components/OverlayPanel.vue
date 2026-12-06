<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useStore } from 'vuex';

// A panel over the page with a dark layer behind it. "center" is a modal, "bottom" is a bottom sheet.
const properties = defineProps({ position: { type: String, default: 'center' } });
const emit = defineEmits(['close']);

const store = useStore();

// The panel takes the keyboard focus (so Escape works) and gives it back to the button that opened it.
// It also takes it again when the panel is replaced (the position changes), once the page is updated.
const panel = ref(null);
const opener = document.activeElement;
const focusPanel = () => panel.value?.focus();
onMounted(focusPanel);
watch(() => properties.position, focusPanel, { flush: 'post' });
onUnmounted(() => opener?.focus());
</script>

<template>
  <div class="layer" :class="position">
    <div
      :key="position"
      ref="panel"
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
