import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '../src/router'
import { useWorkspaceStore } from '../src/stores/workspaceStore'
import ButlerAvatar from '../src/components/butler/ButlerAvatar.vue'
import ModulePlaceholder from '../src/views/ModulePlaceholder.vue'

describe('foundation contracts', () => {
  it('keeps the replaceable assistant asset accessible', () => {
    const wrapper = mount(ButlerAvatar, { props: { name: 'Alfred' } })
    expect(wrapper.get('img').attributes('alt')).toBe('Alfred, your personal assistant')
    expect(wrapper.get('img').attributes('src')).toBe('/images/butler-marketing.webp')
  })
  it('does not invent an authenticated user in the preview', () => {
    setActivePinia(createPinia())
    expect(useWorkspaceStore().displayName).toBe('there')
  })
  it('labels future modules without claiming execution', () => {
    const wrapper = mount(ModulePlaceholder, {
      props: { title: 'Integrations', description: 'Deferred beyond the MVP.' },
      global: { stubs: { VBtn: true } },
    })
    expect(wrapper.text()).toContain('PLANNED MODULE')
    expect(wrapper.text()).toContain('Deferred beyond the MVP.')
  })
  it('resolves the public home, workspace redirect and unknown routes', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })
    await router.push('/')
    expect(router.currentRoute.value.path).toBe('/')
    expect(router.currentRoute.value.meta.public).toBe(true)
    await router.push('/workspace')
    expect(router.currentRoute.value.path).toBe('/dashboard')
    await router.push('/unknown')
    expect(router.currentRoute.value.meta.title).toBe('Page not found')
  })
})
