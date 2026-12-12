import { describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useSessionMonitor } from '../src/composables/useSessionMonitor'
import { useAuthStore } from '../src/stores/authStore'
import { authService } from '../src/services/authService'
vi.mock('../src/services/authService', () => ({ authService: { currentUser: vi.fn() } }))
describe('active session monitoring', () => {
  it('clears suspended identity and redirects a protected page on focus', async () => {
    const pinia = createPinia(),
      router = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: '/tasks', component: { template: '<div />' }, meta: { requiresAuth: true } },
          { path: '/login', component: { template: '<div />' } },
        ],
      })
    await router.push('/tasks')
    const auth = useAuthStore(pinia)
    auth.user = { id: 'one', role: 'user' }
    authService.currentUser.mockResolvedValue(null)
    const wrapper = mount(
      defineComponent({
        setup() {
          useSessionMonitor()
        },
        template: '<div />',
      }),
      { global: { plugins: [pinia, router] } },
    )
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    expect(auth.user).toBeNull()
    expect(router.currentRoute.value.path).toBe('/login')
    wrapper.unmount()
  })
})
