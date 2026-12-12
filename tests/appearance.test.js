import { describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { useAuthStore } from '../src/stores/authStore'
import { useAppearance } from '../src/composables/useAppearance'
const { change } = vi.hoisted(() => ({ change: vi.fn() }))
vi.mock('vuetify', () => ({ useTheme: () => ({ change }) }))
describe('appearance lifecycle', () => {
  it('applies per-account light/dark/system and removes listeners on unmount', async () => {
    let listener
    const media = {
      matches: false,
      addEventListener: vi.fn((type, callback) => {
        listener = callback
      }),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('matchMedia', () => media)
    const pinia = createPinia(),
      auth = useAuthStore(pinia)
    auth.user = { id: 'one', theme: 'dark' }
    const wrapper = mount(
      defineComponent({
        setup() {
          useAppearance()
        },
        template: '<div />',
      }),
      { global: { plugins: [pinia] } },
    )
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(change).toHaveBeenLastCalledWith('butlrDark')
    auth.user.theme = 'system'
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('light')
    media.matches = true
    listener()
    expect(document.documentElement.dataset.theme).toBe('dark')
    auth.user = null
    await nextTick()
    expect(document.documentElement.dataset.theme).toBe('light')
    wrapper.unmount()
    expect(media.removeEventListener).toHaveBeenCalledWith('change', listener)
    vi.unstubAllGlobals()
  })
})
