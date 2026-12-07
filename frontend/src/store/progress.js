const STORAGE_KEY = 'plushop';

const emptyForm = () => ({ name: '', email: '', phone: '', address: '', city: '' });

// What survives a page refresh. The card is never part of it.
export const initialProgress = () => ({
  step: 'products',
  selection: null,
  form: emptyForm(),
  order: null,
  transaction: null,
  // True while the request that starts the payment is waiting for its answer.
  paying: false,
});

export function loadProgress() {
  try {
    return { ...initialProgress(), ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return initialProgress();
  }
}

// Vuex plugin: saves the progress after every mutation.
export const saveProgress = (store) =>
  store.subscribe((_, { step, selection, form, order, transaction, paying }) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ step, selection, form, order, transaction, paying })),
  );
