import { initialProgress, loadProgress, saveProgress } from '../../src/store/progress';

describe('progress', () => {
  beforeEach(() => localStorage.clear());

  it('starts on the products step when nothing is saved', () => {
    expect(loadProgress()).toEqual(initialProgress());
  });

  it('restores what was saved', () => {
    localStorage.setItem('plushop', JSON.stringify({ step: 'summary', order: { id: 'o1' } }));
    expect(loadProgress()).toMatchObject({ step: 'summary', order: { id: 'o1' }, selection: null });
  });

  it('starts again when the saved data is broken', () => {
    localStorage.setItem('plushop', '{not json');
    expect(loadProgress()).toEqual(initialProgress());
  });

  it('saves only the progress after each mutation, never the card or its token', () => {
    let listener;
    const fakeStore = { subscribe: (callback) => (listener = callback) };
    saveProgress(fakeStore);
    listener(
      {},
      {
        ...initialProgress(),
        step: 'checkout',
        cardToken: 'tok_secret',
        acceptance: { acceptanceToken: 'acc_secret' },
        products: [{ id: 'p1' }],
      },
    );

    const saved = JSON.parse(localStorage.getItem('plushop'));
    expect(saved.step).toBe('checkout');
    expect(Object.keys(saved).sort()).toEqual([
      'form',
      'order',
      'paying',
      'selection',
      'step',
      'transaction',
    ]);
    expect(localStorage.getItem('plushop')).not.toContain('tok_secret');
    expect(localStorage.getItem('plushop')).not.toContain('acc_secret');
  });
});
