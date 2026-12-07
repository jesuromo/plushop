import { mount } from '@vue/test-utils';
import ProductList from '../../src/components/ProductList.vue';
import { fakeStore, products } from '../helpers/fakeStore';

const render = (state) => {
  const { store, actions } = fakeStore(state);
  return { wrapper: mount(ProductList, { global: { plugins: [store] } }), actions };
};

describe('ProductList', () => {
  it('shows a loading text while there are no products', () => {
    expect(render().wrapper.text()).toContain('Loading products...');
  });

  it('shows the error of the products instead of the loading text', () => {
    const { wrapper } = render({ productsError: 'API is down' });
    expect(wrapper.find('[role="alert"]').text()).toBe('API is down');
    expect(wrapper.text()).not.toContain('Loading products...');
  });

  it('shows the products with price and stock', () => {
    const { wrapper } = render({ products });
    expect(wrapper.findAll('article')).toHaveLength(2);
    expect(wrapper.text()).toContain('Dragon');
    expect(wrapper.text()).toContain('3 in stock');
    expect(wrapper.text()).toContain('Out of stock');
  });

  it('shows the image of the product, or its initial when it has none or it fails to load', async () => {
    const { wrapper } = render({ products });
    const images = wrapper.findAll('.image');
    expect(images[0].find('img').attributes('src')).toBe('https://img.test/dragon.jpg');
    expect(images[0].find('img').attributes('alt')).toBe('Dragon');
    expect(images[1].find('img').exists()).toBe(false);
    expect(images[1].text()).toBe('P');

    await images[0].find('img').trigger('error');
    expect(images[0].find('img').exists()).toBe(false);
    expect(images[0].text()).toBe('D');
  });

  it('disables the button of a product without stock', () => {
    const { wrapper } = render({ products });
    const buttons = wrapper.findAll('button');
    expect(buttons[0].attributes('disabled')).toBeUndefined();
    expect(buttons[1].attributes('disabled')).toBeDefined();
  });

  it('starts the checkout with quantity 1 by default', async () => {
    const { wrapper, actions } = render({ products });
    await wrapper.findAll('button')[0].trigger('click');
    expect(actions.startCheckout.mock.calls[0][1]).toEqual({ productId: 'p1', quantity: 1 });
  });

  it('uses the quantity typed by the customer and blocks one above the stock', async () => {
    const { wrapper, actions } = render({ products });
    await wrapper.find('input').setValue(2);
    await wrapper.find('button').trigger('click');
    expect(actions.startCheckout.mock.calls[0][1]).toEqual({ productId: 'p1', quantity: 2 });

    await wrapper.find('input').setValue(4);
    expect(wrapper.find('button').attributes('disabled')).toBeDefined();
  });

  it('blocks a quantity that is not a whole number', async () => {
    const { wrapper } = render({ products });
    await wrapper.find('input').setValue(1.5);
    expect(wrapper.find('button').attributes('disabled')).toBeDefined();
  });
});
