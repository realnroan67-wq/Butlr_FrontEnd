import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { authGuard, routes } from '../src/router'
import { useAuthStore } from '../src/stores/authStore'
import { authService } from '../src/services/authService'
import { applyPageMetadata } from '../src/utils/pageMetadata'
import LandingView from '../src/views/public/LandingView.vue'
import PublicDashboardPreview from '../src/components/marketing/PublicDashboardPreview.vue'
import MarketingHeader from '../src/components/marketing/MarketingHeader.vue'
import LegalPendingView from '../src/views/public/LegalPendingView.vue'
vi.mock('../src/services/authService', () => ({ authService: { currentUser: vi.fn() } }))
beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})
describe('public product boundary', () => {
  it('opens every public page without checking a session, including for a known signed-in user', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })
    for (const path of ['/', '/roadmap', '/privacy', '/terms']) {
      const route = router.resolve(path)
      expect(route.meta.public).toBe(true)
      expect(await authGuard(route)).toBe(true)
    }
    useAuthStore().user = { id: 'private-fixture', role: 'admin' }
    expect(await authGuard(router.resolve('/'))).toBe(true)
    expect(authService.currentUser).not.toHaveBeenCalled()
    expect(router.resolve('/dashboard').meta.requiresAuth).toBe(true)
    expect(router.resolve('/admin/users').meta.role).toBe('admin')
  })
  it('preserves protection for workspace and administrator routes', async () => {
    authService.currentUser.mockResolvedValue(null)
    const router = createRouter({ history: createMemoryHistory(), routes })
    expect(await authGuard(router.resolve('/tasks'))).toBe('/login')
    expect(await authGuard(router.resolve('/admin/users'))).toBe('/login')
  })
  it('keeps roadmap claims distinct and registration discoverable', () => {
    const wrapper = mount(LandingView, {
      global: { stubs: { RouterLink: RouterLinkStub, PublicDashboardPreview: true } },
    })
    expect(wrapper.get('h1').text()).toContain('Your personal butler.')
    expect(wrapper.text()).toContain('PLANNED, NOT AVAILABLE YET')
    expect(wrapper.text()).toContain('Conversational AI is part of our future vision.')
    expect(
      wrapper.findAllComponents(RouterLinkStub).filter((link) => link.props('to') === '/register')
        .length,
    ).toBeGreaterThan(1)
    expect(wrapper.text()).not.toMatch(/trusted by|five.star|million users/i)
  })
  it('renders only fictional dashboard props and disables preview interactions', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    useAuthStore().user = {
      id: 'private-fixture',
      name: 'PRIVATE_DO_NOT_RENDER',
      email: 'private@example.test',
    }
    const wrapper = mount(PublicDashboardPreview, {
      global: { stubs: { RouterLink: RouterLinkStub, VIcon: true } },
    })
    expect(wrapper.text()).toContain('Alex')
    expect(wrapper.text()).toContain('Fictional demonstration data')
    expect(wrapper.text()).not.toContain('PRIVATE_DO_NOT_RENDER')
    expect(wrapper.get('.preview-canvas').attributes()).toHaveProperty('inert')
    expect(wrapper.get('.preview-canvas').attributes('aria-hidden')).toBe('true')
    expect(authService.currentUser).not.toHaveBeenCalled()
    wrapper.unmount()
    vi.unstubAllGlobals()
  })
  it('supports a mobile disclosure and restores keyboard focus on Escape', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div />' } }],
    })
    await router.push('/')
    const wrapper = mount(MarketingHeader, {
      attachTo: document.body,
      global: { plugins: [router], stubs: { RouterLink: RouterLinkStub } },
    })
    const toggle = wrapper.get('.marketing-menu-toggle')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    await wrapper.get('nav').trigger('keydown', { key: 'Escape' })
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle.element)
    wrapper.unmount()
  })
  it('does not invent legal policies or contact details', () => {
    for (const kind of ['privacy', 'terms']) {
      const wrapper = mount(LegalPendingView, {
        props: { kind },
        global: { stubs: { RouterLink: RouterLinkStub } },
      })
      expect(wrapper.text()).toContain('not a legal policy or agreement')
      expect(wrapper.text()).toContain('review and approval')
      expect(wrapper.text()).not.toMatch(/mailto:|@butlr/)
    }
  })
  it('sets sharing metadata and excludes sensitive query values from private-page canonicals', () => {
    applyPageMetadata({ path: '/', meta: { public: true } })
    expect(document.title).toBe('BUTLR — Your Personal Digital Butler')
    expect(document.head.querySelector('meta[property="og:image"]').content).toMatch(
      /butlr-social\.jpg$/,
    )
    expect(document.head.querySelector('meta[name="robots"]').content).toBe('index, follow')
    applyPageMetadata({
      path: '/reset-password',
      query: { token: 'private-test-token' },
      meta: { title: 'Account recovery' },
    })
    expect(document.head.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow')
    expect(document.head.querySelector('link[rel="canonical"]').href).not.toContain(
      'private-test-token',
    )
    applyPageMetadata({ path: '/privacy', meta: { public: true } })
    expect(document.head.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow')
  })
})
