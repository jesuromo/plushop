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

// The page behind does not scroll while the panel is open (on a phone the swipe would move it).
onMounted(() => {
  document.body.style.overflow = 'hidden';
  focusPanel();
});
watch(() => properties.position, focusPanel, { flush: 'post' });
onUnmounted(() => {
  document.body.style.overflow = '';
  opener?.focus();
});

// Focus trap: Tab and Shift+Tab go around the controls of the panel instead of leaving it for the page behind.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea';
function keepFocusInside(event) {
  const controls = [...panel.value.querySelectorAll(FOCUSABLE)];
  if (controls.length === 0) return;
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === panel.value)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}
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
      @keydown.tab="keepFocusInside"
    >
      <p v-if="store.state.error" class="error" role="alert">{{ store.state.error }}</p>
      <slot />
    </div>
  </div>
</template>
