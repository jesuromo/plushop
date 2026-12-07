import { mount } from '@vue/test-utils';
import CheckoutForm from '../../src/components/CheckoutForm.vue';
import { fakeStore, products } from '../helpers/fakeStore';

const render = () => {
  const { store, actions } = fakeStore({ products, selection: { productId: 'p1', quantity: 2 } });
  return { wrapper: mount(CheckoutForm, { global: { plugins: [store] } }), actions };
};

const field = (wrapper, autocomplete) => wrapper.find(`input[autocomplete="${autocomplete}"]`);

async function fillValid(wrapper) {
  await field(wrapper, 'cc-number').setValue('4242424242424242');
  await field(wrapper, 'cc-exp').setValue('1299');
  await field(wrapper, 'cc-csc').setValue('123');
  await field(wrapper, 'cc-name').setValue('Test Card');
  await field(wrapper, 'name').setValue('Ana Perez');
  await field(wrapper, 'email').setValue('ana@test.com');
  await field(wrapper, 'tel').setValue('3123332222');
  await field(wrapper, 'street-address').setValue('Street 1');
  await field(wrapper, 'address-level2').setValue('Bogota');
}

describe('CheckoutForm', () => {
  it('shows the product and quantity', () => {
    expect(render().wrapper.text()).toContain('2 x Dragon');
  });

  it('formats the card number and shows the brand', async () => {
    const { wrapper } = render();
    await field(wrapper, 'cc-number').setValue('4242424242424242');
    expect(field(wrapper, 'cc-number').element.value).toBe('4242 4242 4242 4242');
    expect(wrapper.find('.badge').text()).toBe('VISA');
  });

  it('keeps only digits in the phone, the cvc and the expiry', async () => {
    const { wrapper } = render();
    await field(wrapper, 'tel').setValue('312 333-2222abc99');
    await field(wrapper, 'cc-csc').setValue('1a2b3c4');
    await field(wrapper, 'cc-exp').setValue('12/3x0');
    expect(field(wrapper, 'tel').element.value).toBe('312 333 222299');
    expect(field(wrapper, 'cc-csc').element.value).toBe('123');
    expect(field(wrapper, 'cc-exp').element.value).toBe('12/30');
  });

  it('shows the errors and does not continue with invalid data', async () => {
    const { wrapper, actions } = render();
    await wrapper.find('form').trigger('submit');
    expect(wrapper.findAll('small.error').length).toBeGreaterThan(5);
    expect(actions.submitCheckout).not.toHaveBeenCalled();
  });

  it('sends the card and the delivery data when everything is valid', async () => {
    const { wrapper, actions } = render();
    await fillValid(wrapper);
    await wrapper.find('form').trigger('submit');
    expect(wrapper.findAll('small.error')).toHaveLength(0);
    expect(actions.submitCheckout.mock.calls[0][1]).toEqual({
      card: { number: '4242 4242 4242 4242', expiry: '12/99', cvc: '123', holder: 'Test Card' },
      form: {
        name: 'Ana Perez',
        email: 'ana@test.com',
        phone: '3123332222',
        address: 'Street 1',
        city: 'Bogota',
      },
    });
  });

  it('cancels the checkout', async () => {
    const { wrapper, actions } = render();
    await wrapper.find('button.secondary').trigger('click');
    expect(actions.cancelCheckout).toHaveBeenCalled();
  });
});
