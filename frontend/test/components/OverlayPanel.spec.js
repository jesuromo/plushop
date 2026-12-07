import { enableAutoUnmount, mount } from '@vue/test-utils';
import { h } from 'vue';
import OverlayPanel from '../../src/components/OverlayPanel.vue';
import { fakeStore } from '../helpers/fakeStore';

enableAutoUnmount(afterEach);

const render = ({ state, properties = {}, content = '<p>Content</p>' } = {}) => {
  const { store } = fakeStore(state);
  return mount(OverlayPanel, {
    props: properties,
    slots: { default: content },
    global: { plugins: [store] },
    attachTo: document.body,
  });
};

// The panel opens with a v-if inside a page that is already on screen, like in the app.
const renderOpening = () => {
  const { store } = fakeStore();
  const host = {
    props: ['show'],
    setup: (properties) => () =>
      properties.show ? h(OverlayPanel, null, { default: () => h('p', 'Content') }) : null,
  };
  return mount(host, { props: { show: false }, global: { plugins: [store] }, attachTo: document.body });
};

describe('OverlayPanel', () => {
  it('shows the content in a dialog that takes the focus', async () => {
    const wrapper = renderOpening();
    await wrapper.setProps({ show: true });
    expect(wrapper.find('[role="dialog"]').text()).toContain('Content');
    expect(document.activeElement).toBe(wrapper.find('[role="dialog"]').element);
  });

  it('is a modal by default and a bottom sheet when asked', () => {
    expect(render().find('.layer').classes()).toContain('center');
    expect(
      render({ properties: { position: 'bottom' } })
        .find('.layer')
        .classes(),
    ).toContain('bottom');
  });

  it('shows the error of the store', () => {
    const wrapper = render({ state: { error: 'Card declined' } });
    expect(wrapper.find('[role="alert"]').text()).toBe('Card declined');
  });

  it('asks to close with Escape', async () => {
    const wrapper = render();
    await wrapper.find('[role="dialog"]').trigger('keydown.esc');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('stops the page behind from scrolling while it is open', () => {
    const wrapper = render();
    expect(document.body.style.overflow).toBe('hidden');
    wrapper.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('keeps the focus inside with Tab and Shift+Tab', async () => {
    const wrapper = render({
      content: '<button id="first">A</button><button disabled>B</button><button id="last">C</button>',
    });
    const dialog = wrapper.find('[role="dialog"]');
    const first = wrapper.find('#first').element;
    const last = wrapper.find('#last').element;

    await dialog.trigger('keydown.tab', { shiftKey: true });
    expect(document.activeElement).toBe(last);
    await dialog.trigger('keydown.tab');
    expect(document.activeElement).toBe(first);
    await dialog.trigger('keydown.tab', { shiftKey: true });
    expect(document.activeElement).toBe(last);

    // In the middle, Tab is left to the browser.
    first.focus();
    await dialog.trigger('keydown.tab');
    expect(document.activeElement).toBe(first);
  });

  it('does nothing with Tab when there is nothing to focus', async () => {
    const dialog = render().find('[role="dialog"]');
    await dialog.trigger('keydown.tab');
    expect(document.activeElement).toBe(dialog.element);
  });

  it('gives the focus back to the element that opened it', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const wrapper = renderOpening();
    await wrapper.setProps({ show: true });
    await wrapper.setProps({ show: false });
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
