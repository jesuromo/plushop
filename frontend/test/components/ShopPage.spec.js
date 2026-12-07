import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ShopPage from '../../src/pages/ShopPage.vue';
import { fakeRouter } from '../helpers/fakeRouter';
import { fakeStore, order, products, transaction } from '../helpers/fakeStore';

enableAutoUnmount(afterEach);

const render = async (state, address = '/') => {
  const { store, actions } = fakeStore({ products, ...state });
  const router = await fakeRouter(address);
  const wrapper = mount(ShopPage, { global: { plugins: [store, router] }, attachTo: document.body });
  await flushPromises();
  return { wrapper, actions, router, store };
};

describe('ShopPage', () => {
  it('loads the products and resumes a payment when it starts', async () => {
    const { actions } = await render();
    expect(actions.loadProducts).toHaveBeenCalled();
    expect(actions.resume).toHaveBeenCalled();
  });

  it('shows the products', async () => {
    const { wrapper } = await render();
    expect(wrapper.text()).toContain('Choose your plush');
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
  });

  it('shows the error of the page when no panel is open', async () => {
    const { wrapper } = await render({ error: 'API is down' });
    expect(wrapper.find('main > p.error').text()).toBe('API is down');
  });

  it('shows the card form in a modal over the products', async () => {
    const { wrapper } = await render({ step: 'checkout', selection: { productId: 'p1', quantity: 1 } });
    expect(wrapper.find('.layer.center').exists()).toBe(true);
    expect(wrapper.text()).toContain('Payment and delivery');
    expect(wrapper.text()).toContain('Choose your plush');
  });

  it('discards the form with Escape', async () => {
    const { wrapper, actions } = await render({
      step: 'checkout',
      selection: { productId: 'p1', quantity: 1 },
    });
    await wrapper.find('[role="dialog"]').trigger('keydown.esc');
    expect(actions.cancelCheckout).toHaveBeenCalled();
  });

  it('shows the summary in a bottom sheet and goes back to the form with Escape', async () => {
    const { wrapper, actions } = await render({ step: 'summary', order });
    expect(wrapper.find('.layer.bottom').exists()).toBe(true);
    await wrapper.find('[role="dialog"]').trigger('keydown.esc');
    expect(actions.backToCheckout).toHaveBeenCalled();
  });

  it('asks before leaving the page only while the payment request is on its way', async () => {
    const leave = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const { wrapper, store } = await render({ step: 'summary', order, paying: true, cardToken: 'tok_1' });
    expect(leave()).toBe(true);

    store.commit('setState', { paying: false, cardToken: null });
    await flushPromises();
    expect(leave()).toBe(false);

    store.commit('setState', { paying: true, cardToken: 'tok_2' });
    await flushPromises();
    wrapper.unmount();
    expect(leave()).toBe(false);
  });

  it('shows only the result at the end', async () => {
    const { wrapper } = await render({
      step: 'result',
      transaction: transaction('APPROVED'),
    });
    expect(wrapper.text()).toContain('Payment approved');
    expect(wrapper.text()).not.toContain('Choose your plush');
  });

  describe('the address', () => {
    const approved = transaction('APPROVED');

    it('opens the result of the transaction in the address', async () => {
      const { actions } = await render({}, '/?transaction=t1');
      expect(actions.loadTransaction.mock.calls[0][1]).toBe('t1');
      expect(actions.resume).not.toHaveBeenCalled();
    });

    it('clears the address when that transaction cannot be opened', async () => {
      const { router } = await render({}, '/?transaction=bad');
      expect(router.currentRoute.value.query).toEqual({});
    });

    it('writes the transaction in the address when the result appears and clears it when it ends', async () => {
      const { router, store } = await render();
      expect(router.currentRoute.value.query).toEqual({});

      store.commit('setState', { step: 'result', transaction: approved });
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({ transaction: 't1' });

      store.commit('setState', { step: 'products', transaction: null });
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({});
    });

    it('writes the address when the page starts on a result saved in the browser', async () => {
      const { router } = await render({ step: 'result', transaction: approved });
      expect(router.currentRoute.value.query).toEqual({ transaction: 't1' });
    });
  });
});
