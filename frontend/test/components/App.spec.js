import { flushPromises, mount } from '@vue/test-utils';
import App from '../../src/App.vue';
import { fakeRouter } from '../helpers/fakeRouter';
import { fakeStore, money, products } from '../helpers/fakeStore';

const render = async (state) => {
  const { store } = fakeStore({ products, ...state });
  const page = { render: () => 'The page of the route' };
  const router = await fakeRouter('/', page);
  const wrapper = mount(App, { global: { plugins: [store, router] } });
  await flushPromises();
  return wrapper;
};

describe('App', () => {
  it('shows the page of the route under the header', async () => {
    const wrapper = await render();
    expect(wrapper.find('h1').text()).toBe('Plushop');
    expect(wrapper.text()).toContain('The page of the route');
  });

  it('marks the current step', async () => {
    const wrapper = await render();
    expect(wrapper.find('.steps .active').text()).toBe('Products');
  });

  it('marks the steps already done', async () => {
    const wrapper = await render({
      step: 'result',
      transaction: { id: 't1', status: 'APPROVED', amount: money(3) },
    });
    expect(wrapper.find('.steps .active').text()).toBe('Result');
    expect(wrapper.findAll('.steps .done')).toHaveLength(3);
  });
});
