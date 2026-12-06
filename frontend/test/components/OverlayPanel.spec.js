import { mount } from '@vue/test-utils';
import { h } from 'vue';
import OverlayPanel from '../../src/components/OverlayPanel.vue';
import { fakeStore } from '../helpers/fakeStore';

const render = (state, properties = {}) => {
  const { store } = fakeStore(state);
  return mount(OverlayPanel, { props: properties, slots: { default: '<p>Content</p>' }, global: { plugins: [store] }, attachTo: document.body });
};

// The panel opens with a v-if inside a page that is already on screen, like in the app.
const renderOpening = () => {
  const { store } = fakeStore();
  const host = {
    props: ['show'],
    setup: (properties) => () => (properties.show ? h(OverlayPanel, null, { default: () => h('p', 'Content') }) : null),
  };
  return mount(host, { props: { show: false }, global: { plugins: [store] }, attachTo: document.body });
};

describe('OverlayPanel', () => {
  it('shows the content in a dialog that takes the focus', async () => {
    const wrapper = renderOpening();
    await wrapper.setProps({ show: true });
    expect(wrapper.find('[role="dialog"]').text()).toContain('Content');
    expect(document.activeElement).toBe(wrapper.find('[role="dialog"]').element);
    wrapper.unmount();
  });

  it('is a modal by default and a bottom sheet when asked', () => {
    const modal = render();
    expect(modal.find('.layer').classes()).toContain('center');
    const sheet = render({}, { position: 'bottom' });
    expect(sheet.find('.layer').classes()).toContain('bottom');
    modal.unmount();
    sheet.unmount();
  });

  it('shows the error of the store', () => {
    const wrapper = render({ error: 'Card declined' });
    expect(wrapper.find('[role="alert"]').text()).toBe('Card declined');
    wrapper.unmount();
  });

  it('asks to close with Escape', async () => {
    const wrapper = render();
    await wrapper.find('[role="dialog"]').trigger('keydown.esc');
    expect(wrapper.emitted('close')).toHaveLength(1);
    wrapper.unmount();
  });

  it('gives the focus back to the element that opened it', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const wrapper = renderOpening();
    await wrapper.setProps({ show: true });
    await wrapper.setProps({ show: false });
    expect(document.activeElement).toBe(opener);
    wrapper.unmount();
    opener.remove();
  });
});
