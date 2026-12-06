const STORAGE_KEY = 'plushop';

const emptyForm = () => ({ name: '', email: '', phone: '', address: '', city: '' });

// What survives a page refresh. The card is never part of it, and neither is its token.
export const initialProgress = () => ({
  step: 'products',
  selection: null,
  form: emptyForm(),
  order: null,
  transaction: null,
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
  store.subscribe((_, { step, selection, form, order, transaction }) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ step, selection, form, order, transaction })),
  );
