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

const acceptance = {
  acceptanceToken: 'acc_1',
  acceptancePermalink: 'https://gateway.test/terms.pdf',
};
const ready = { cardToken: 'tok_1', acceptance };

const render = (state) => {
  const { store, actions } = fakeStore({ products, order, ...state });
  return { wrapper: mount(OrderSummary, { global: { plugins: [store] } }), actions };
};

describe('OrderSummary', () => {
  it('shows the items, the fees, the total and the delivery', () => {
    const { wrapper } = render(ready);
    const text = wrapper.text();
    expect(text).toContain('2 x Dragon');
    expect(text).toContain('1 x unknown');
    expect(text).toContain('Service fee');
    expect(text).toContain('238.000');
    expect(text).toContain('Delivery to Street 1, Bogota');
  });

  it('links the terms of the gateway in a new tab', () => {
    const link = render(ready).wrapper.find('.terms a');
    expect(link.attributes('href')).toBe('https://gateway.test/terms.pdf');
    expect(link.attributes('target')).toBe('_blank');
  });

  it('pays only after the terms are accepted', async () => {
    const { wrapper, actions } = render(ready);
    const payButton = () => wrapper.find('button:not(.secondary)');
    expect(payButton().attributes('disabled')).toBeDefined();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    expect(payButton().attributes('disabled')).toBeUndefined();

    await payButton().trigger('click');
    expect(actions.pay).toHaveBeenCalled();
  });

  it('shows the paying state and blocks the button', async () => {
    const { wrapper } = render({ ...ready, loading: true });
    await wrapper.find('input[type="checkbox"]').setValue(true);
    expect(wrapper.find('button:not(.secondary)').text()).toBe('Paying...');
    expect(wrapper.find('button:not(.secondary)').attributes('disabled')).toBeDefined();
  });

  it('asks for the card again when the tokens are gone (after a refresh)', () => {
    const { wrapper } = render({ cardToken: null, acceptance: null });
    expect(wrapper.text()).toContain('Enter it again to pay');
    expect(wrapper.find('.terms').exists()).toBe(false);
    expect(wrapper.findAll('button')).toHaveLength(1);
  });

  it('says that it is checking a payment that was in progress (after a refresh)', () => {
    const { wrapper } = render({ paying: true, loading: true });
    expect(wrapper.text()).toContain('Checking the payment that was in progress');
    expect(wrapper.text()).not.toContain('Enter it again to pay');
    expect(wrapper.find('button.secondary').attributes('disabled')).toBeDefined();
  });

  it('goes back to edit', async () => {
    const { wrapper, actions } = render({ cardToken: null });
    await wrapper.find('button.secondary').trigger('click');
    expect(actions.backToCheckout).toHaveBeenCalled();
  });
});
