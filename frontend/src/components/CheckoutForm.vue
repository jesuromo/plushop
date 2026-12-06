<script setup>
import { computed, reactive, ref } from 'vue';
import { useStore } from 'vuex';
import { detectBrand, formatCardNumber, formatExpiry, isValidCardNumber, isValidExpiry } from '../card';

const store = useStore();

// The card lives only in this component: it is never saved in the store or in the browser storage.
const card = reactive({ number: '', expiry: '', cvc: '', holder: '' });
const form = reactive({ ...store.state.form });
const errors = ref({});

const brand = computed(() => detectBrand(card.number));
const product = computed(() => store.getters.selectedProduct);

const onNumber = (event) => (card.number = formatCardNumber(event.target.value));
const onExpiry = (event) => (card.expiry = formatExpiry(event.target.value));

function validate() {
  const found = {};
  if (!isValidCardNumber(card.number)) found.number = 'Enter a valid card number';
  else if (!brand.value) found.number = 'Only Visa and MasterCard are accepted';
  if (!isValidExpiry(card.expiry)) found.expiry = 'Use MM/YY, not expired';
  if (!/^\d{3}$/.test(card.cvc)) found.cvc = '3 digits';
  if (!card.holder.trim()) found.holder = 'Required';
  if (!form.name.trim()) found.name = 'Required';
  if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = 'Enter a valid email';
  if (!/^\+?\d{7,15}$/.test(form.phone)) found.phone = '7 to 15 digits';
  if (!form.address.trim()) found.address = 'Required';
  if (!form.city.trim()) found.city = 'Required';
  errors.value = found;
  return Object.keys(found).length === 0;
}

const submit = () => {
  if (validate()) store.dispatch('submitCheckout', { card: { ...card }, form: { ...form } });
};
</script>

<template>
  <form class="panel" novalidate @submit.prevent="submit">
    <h2>Payment and delivery</h2>
    <p v-if="product" class="muted">{{ store.state.selection.quantity }} x {{ product.name }}</p>

    <h3>Credit card</h3>
    <label>
      Card number
      <span class="with-badge">
        <input :value="card.number" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" @input="onNumber" />
        <span v-if="brand" class="badge" :class="brand.toLowerCase()">{{ brand }}</span>
      </span>
      <small v-if="errors.number" class="error">{{ errors.number }}</small>
    </label>
    <div class="row">
      <label>
        Expiry
        <input :value="card.expiry" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" @input="onExpiry" />
        <small v-if="errors.expiry" class="error">{{ errors.expiry }}</small>
      </label>
      <label>
        CVC
        <input v-model="card.cvc" inputmode="numeric" maxlength="3" autocomplete="cc-csc" placeholder="123" />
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
        <input v-model="form.phone" type="tel" autocomplete="tel" />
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
      <button type="button" class="secondary" @click="store.commit('reset')">Cancel</button>
      <button type="submit" :disabled="store.state.loading">
        {{ store.state.loading ? 'Checking...' : 'Continue' }}
      </button>
    </div>
  </form>
</template>
