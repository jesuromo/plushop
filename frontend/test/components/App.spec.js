import { mount } from '@vue/test-utils';
import App from '../../src/App.vue';
import { fakeStore, money, products } from '../helpers/fakeStore';

const order = {
  id: 'o1',
  items: [],
  pricing: { basePrice: money(1), serviceFee: money(1), deliveryFee: money(1), total: money(3) },
  delivery: { address: 'Street 1', city: 'Bogota' },
};

const render = (state) => {
  const { store, actions, mutations } = fakeStore({ products, ...state });
  return { wrapper: mount(App, { global: { plugins: [store] }, attachTo: document.body }), actions, mutations };
};

describe('App', () => {
  it('loads the products and resumes a payment when it starts', () => {
    const { wrapper, actions } = render();
    expect(actions.loadProducts).toHaveBeenCalled();
    expect(actions.resume).toHaveBeenCalled();
    wrapper.unmount();
  });

  it('shows the products and marks the current step', () => {
    const { wrapper } = render();
    expect(wrapper.text()).toContain('Choose your plush');
    expect(wrapper.find('.steps .active').text()).toBe('Products');
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('shows the error of the page when no panel is open', () => {
    const { wrapper } = render({ error: 'API is down' });
    expect(wrapper.find('main > p.error').text()).toBe('API is down');
    wrapper.unmount();
  });

  it('shows the card form in a modal over the products', () => {
    const { wrapper } = render({ step: 'checkout', selection: { productId: 'p1', quantity: 1 } });
    expect(wrapper.find('.layer.center').exists()).toBe(true);
    expect(wrapper.text()).toContain('Payment and delivery');
    expect(wrapper.text()).toContain('Choose your plush');
    wrapper.unmount();
  });

  it('discards the form with Escape', async () => {
    const { wrapper, mutations } = render({ step: 'checkout', selection: { productId: 'p1', quantity: 1 } });
    await wrapper.find('[role="dialog"]').trigger('keydown.esc');
    expect(mutations.reset).toHaveBeenCalled();
    wrapper.unmount();
  });

  it('shows the summary in a bottom sheet and goes back to the form with Escape', async () => {
    const { wrapper, actions } = render({ step: 'summary', order });
    expect(wrapper.find('.layer.bottom').exists()).toBe(true);
    await wrapper.find('[role="dialog"]').trigger('keydown.esc');
    expect(actions.backToCheckout).toHaveBeenCalled();
    wrapper.unmount();
  });

  it('shows only the result at the end', () => {
    const { wrapper } = render({ step: 'result', transaction: { id: 't1', status: 'APPROVED', amount: money(3) } });
    expect(wrapper.text()).toContain('Payment approved');
    expect(wrapper.text()).not.toContain('Choose your plush');
    wrapper.unmount();
  });
});
