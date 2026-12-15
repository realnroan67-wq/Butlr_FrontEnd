import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ActionButton from '../src/components/common/ActionButton.vue'
describe('action button pending state', () => {
  it('runs an asynchronous action once and restores the button after completion', async () => {
    let finish
    const action = vi.fn(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    const wrapper = mount(ActionButton, {
      attrs: { onClick: action, type: 'button' },
      slots: { default: 'Save' },
    })
    const first = wrapper.trigger('click')
    const second = wrapper.trigger('click')
    await Promise.all([first, second])
    expect(action).toHaveBeenCalledOnce()
    expect(wrapper.get('button').element.disabled).toBe(true)
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('.action-spinner').exists()).toBe(true)
    finish()
    await flushPromises()
    expect(wrapper.get('button').element.disabled).toBe(false)
    expect(wrapper.find('.action-spinner').exists()).toBe(false)
  })
  it('supports form loading and retains ordinary native button behavior', async () => {
    const wrapper = mount(ActionButton, {
      props: { loading: true },
      attrs: { type: 'submit', 'aria-label': 'Save profile' },
      slots: { default: 'Save' },
    })
    expect(wrapper.attributes('type')).toBe('submit')
    expect(wrapper.get('button').element.disabled).toBe(true)
    await wrapper.setProps({ loading: false })
    expect(wrapper.get('button').element.disabled).toBe(false)
    expect(wrapper.attributes('aria-label')).toBe('Save profile')
  })
})
