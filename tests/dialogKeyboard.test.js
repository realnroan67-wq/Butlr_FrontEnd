import { afterEach, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ModalDialog from '../src/components/common/ModalDialog.vue'
afterEach(() => {
  vi.restoreAllMocks()
  delete HTMLDialogElement.prototype.showModal
  document.body.innerHTML = ''
})
it('wraps Tab and Shift+Tab within the dialog and restores its opener', async () => {
  const opener = document.createElement('button')
  document.body.append(opener)
  opener.focus()
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}])
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: vi.fn(function () {
      this.setAttribute('open', '')
    }),
  })
  const wrapper = mount(ModalDialog, {
    attachTo: document.body,
    props: { title: 'Keyboard test' },
    slots: { default: '<input disabled /><button>Last action</button>' },
  })
  const first = wrapper.get('[aria-label="Close dialog"]').element,
    last = wrapper.findAll('button').at(-1).element
  last.focus()
  await wrapper.get('dialog').trigger('keydown', { key: 'Tab' })
  expect(document.activeElement).toBe(first)
  first.focus()
  await wrapper.get('dialog').trigger('keydown', { key: 'Tab', shiftKey: true })
  expect(document.activeElement).toBe(last)
  wrapper.unmount()
  expect(document.activeElement).toBe(opener)
})
