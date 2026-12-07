import { mount } from '@vue/test-utils';
import OrderSummary from '../../src/components/OrderSummary.vue';
import { fakeStore, money, products } from '../helpers/fakeStore';

const order = {
  id: 'o1',
  items: [
    { productId: 'p1', quantity: 2, unitPrice: money(11200000) },
    { productId: 'unknown', quantity: 1, unitPrice: money(100000) },
  ],
  pricing: {
    basePrice: money(22500000),
    serviceFee: money(300000),
    deliveryFee: money(1000000),
    total: money(23800000),
  },
  delivery: { address: 'Street 1', city: 'Bogota' },
};

const render = (state) => {
  const { store, actions } = fakeStore({ products, order, ...state });
  return { wrapper: mount(OrderSummary, { global: { plugins: [store] } }), actions };
};

describe('OrderSummary', () => {
  it('shows the items, the fees, the total and the delivery', () => {
    const { wrapper } = render({ cardToken: 'tok_1' });
    const text = wrapper.text();
    expect(text).toContain('2 x Dragon');
    expect(text).toContain('1 x unknown');
    expect(text).toContain('Service fee');
    expect(text).toContain('238.000');
    expect(text).toContain('Delivery to Street 1, Bogota');
  });

  it('pays with the button', async () => {
    const { wrapper, actions } = render({ cardToken: 'tok_1' });
    await wrapper.find('button:not(.secondary)').trigger('click');
    expect(actions.pay).toHaveBeenCalled();
  });

  it('shows the paying state and blocks the button', () => {
    const { wrapper } = render({ cardToken: 'tok_1', loading: true });
    expect(wrapper.find('button:not(.secondary)').text()).toBe('Paying...');
    expect(wrapper.find('button:not(.secondary)').attributes('disabled')).toBeDefined();
  });

  it('asks for the card again when the token is gone (after a refresh)', () => {
    const { wrapper } = render({ cardToken: null });
    expect(wrapper.text()).toContain('Enter it again to pay');
    expect(wrapper.findAll('button')).toHaveLength(1);
  });

  it('goes back to edit', async () => {
    const { wrapper, actions } = render({ cardToken: null });
    await wrapper.find('button.secondary').trigger('click');
    expect(actions.backToCheckout).toHaveBeenCalled();
  });
});
