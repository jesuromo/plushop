import { mount } from '@vue/test-utils';
import PaymentResult from '../../src/components/PaymentResult.vue';
import { fakeStore, money } from '../helpers/fakeStore';

const render = (status, extra = {}) => {
  const { store, actions } = fakeStore({
    transaction: { id: 't1', status, amount: money(9100000) },
    ...extra,
  });
  return { wrapper: mount(PaymentResult, { global: { plugins: [store] } }), actions };
};

describe('PaymentResult', () => {
  it.each([
    ['APPROVED', 'Payment approved'],
    ['DECLINED', 'Payment declined'],
    ['ERROR', 'Payment failed'],
  ])('shows the final result %s', (status, title) => {
    const { wrapper } = render(status);
    expect(wrapper.find('h2').text()).toBe(title);
    expect(wrapper.text()).toContain('Reference t1');
    expect(wrapper.text()).toContain('91.000');
  });

  it('goes back to the products after a final result', async () => {
    const { wrapper, actions } = render('APPROVED');
    await wrapper.find('button').trigger('click');
    expect(actions.finish).toHaveBeenCalled();
  });

  it('shows that the payment is processing, without buttons', () => {
    const { wrapper } = render('PENDING');
    expect(wrapper.find('h2').text()).toBe('Processing your payment...');
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('offers to check again when it takes too long', async () => {
    const { wrapper, actions } = render('PENDING', { stillProcessing: true });
    await wrapper.find('button').trigger('click');
    expect(actions.watchTransaction).toHaveBeenCalled();
  });
});
