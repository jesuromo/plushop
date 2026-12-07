<script setup>
import { computed, reactive, ref } from 'vue';
import { useStore } from 'vuex';
import { detectBrand } from '../utils/card';
import { formatCardNumber, formatExpiry, formatPhone, keepDigits } from '../utils/format';
import { validateCheckout } from '../utils/validation';

const store = useStore();

// The card lives only in this component: it is never saved in the store or in the browser storage.
const card = reactive({ number: '', expiry: '', cvc: '', holder: '' });
const form = reactive({ ...store.state.form });
const errors = ref({});

const brand = computed(() => detectBrand(card.number));
const product = computed(() => store.getters.selectedProduct);

// The typed value is also written back to the input, otherwise a rejected character would stay on screen.
const onNumber = (event) => (event.target.value = card.number = formatCardNumber(event.target.value));
const onExpiry = (event) => (event.target.value = card.expiry = formatExpiry(event.target.value));
const onCvc = (event) => (event.target.value = card.cvc = keepDigits(event.target.value, 3));
const onPhone = (event) => {
  form.phone = keepDigits(event.target.value, 15);
  event.target.value = formatPhone(form.phone);
};

function validate() {
  errors.value = validateCheckout(card, form);
  return Object.keys(errors.value).length === 0;
}

const submit = () => {
  if (validate()) store.dispatch('submitCheckout', { card: { ...card }, form: { ...form } });
};
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <h2>Payment and delivery</h2>
    <p v-if="product" class="muted">{{ store.state.selection.quantity }} x {{ product.name }}</p>

    <h3>Credit card</h3>
    <label>
      Card number
      <span class="with-badge">
        <input
          :value="card.number"
          inputmode="numeric"
          autocomplete="cc-number"
          placeholder="4242 4242 4242 4242"
          @input="onNumber"
        />
        <span v-if="brand" class="badge" :class="brand.toLowerCase()">{{ brand }}</span>
      </span>
      <small v-if="errors.number" class="error">{{ errors.number }}</small>
    </label>
    <div class="row">
      <label>
        Expiry
        <input
          :value="card.expiry"
          inputmode="numeric"
          autocomplete="cc-exp"
          placeholder="MM/YY"
          @input="onExpiry"
        />
        <small v-if="errors.expiry" class="error">{{ errors.expiry }}</small>
      </label>
      <label>
        CVC
        <input :value="card.cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" @input="onCvc" />
        <small v-if="errors.cvc" class="error">{{ errors.cvc }}</small>
      </label>
    </div>
    <label>
      Name on the card
      <input v-model="card.holder" autocomplete="cc-name" />
      <small v-if="errors.holder" class="error">{{ errors.holder }}</small>
    </label>

    <h3>Delivery</h3>
    <label>
      Full name
      <input v-model="form.name" autocomplete="name" />
      <small v-if="errors.name" class="error">{{ errors.name }}</small>
    </label>
    <div class="row">
      <label>
        Email
        <input v-model="form.email" type="email" autocomplete="email" />
        <small v-if="errors.email" class="error">{{ errors.email }}</small>
      </label>
      <label>
        Phone
        <input
          :value="formatPhone(form.phone)"
          type="tel"
          inputmode="numeric"
          autocomplete="tel"
          @input="onPhone"
        />
        <small v-if="errors.phone" class="error">{{ errors.phone }}</small>
      </label>
    </div>
    <label>
      Address
      <input v-model="form.address" autocomplete="street-address" />
      <small v-if="errors.address" class="error">{{ errors.address }}</small>
    </label>
    <label>
      City
      <input v-model="form.city" autocomplete="address-level2" />
      <small v-if="errors.city" class="error">{{ errors.city }}</small>
    </label>

    <div class="actions">
      <button type="button" class="secondary" @click="store.dispatch('cancelCheckout')">Cancel</button>
      <button type="submit" :disabled="store.state.loading">
        {{ store.state.loading ? 'Checking...' : 'Continue' }}
      </button>
    </div>
  </form>
</template>
