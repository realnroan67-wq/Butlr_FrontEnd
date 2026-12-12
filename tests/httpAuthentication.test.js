import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
vi.mock('../src/constants/persistence', () => ({ httpMode: true }))
vi.mock('../src/services/authService', () => ({
  authService: { resetPassword: vi.fn(), currentUser: vi.fn() },
}))
import { authService } from '../src/services/authService'
import AuthFormView from '../src/views/auth/AuthFormView.vue'
import { authGuard } from '../src/router'
beforeEach(() => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
})
describe('server authentication UI', () => {
  it('forwards the reset link credential once and clears form and URL after success', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/reset-password', component: AuthFormView, meta: { mode: 'reset' } }],
    })
    await router.push('/reset-password?email=fictional%40butlr.test&token=single-use-test-token')
    await router.isReady()
    const wrapper = mount(AuthFormView, { global: { plugins: [router, createPinia()] } })
    await wrapper.get('input[autocomplete="new-password"]').setValue('StrongPassword123')
    await wrapper.findAll('input[autocomplete="new-password"]')[1].setValue('StrongPassword123')
    let submitted
    authService.resetPassword.mockImplementationOnce(async (input) => {
      submitted = { email: input.email, token: input.token, password: input.password }
    })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(authService.resetPassword).toHaveBeenCalledOnce()
    expect(submitted).toEqual({
      email: 'fictional@butlr.test',
      token: 'single-use-test-token',
      password: 'StrongPassword123',
    })
    expect(router.currentRoute.value.query).toEqual({})
    expect(wrapper.get('input[autocomplete="new-password"]').element.value).toBe('')
    expect(wrapper.text()).toContain('Password changed.')
    expect(wrapper.text()).not.toContain('demonstration')
    wrapper.unmount()
  })
  it('keeps recovery credentials and visible errors available after a failed attempt', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/reset-password', component: AuthFormView, meta: { mode: 'reset' } }],
    })
    await router.push('/reset-password?email=fictional%40butlr.test&token=expired-token')
    const wrapper = mount(AuthFormView, { global: { plugins: [router, createPinia()] } })
    authService.resetPassword.mockRejectedValueOnce(new Error('This reset link expired.'))
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe('This reset link expired.')
    expect(router.currentRoute.value.query.token).toBe('expired-token')
    wrapper.unmount()
  })
  it('preserves signed verification through sign-in without accepting an external redirect', async () => {
    authService.currentUser.mockResolvedValue(null)
    const result = await authGuard({
      path: '/verify-email',
      query: { verification_url: '/email/verify/1/hash?signature=test' },
      meta: { requiresAuth: true },
    })
    expect(result).toEqual({
      path: '/login',
      query: { verification: '/email/verify/1/hash?signature=test' },
    })
  })
  it('gates unverified resources while allowing the verification and onboarding pages', async () => {
    authService.currentUser.mockResolvedValue({
      id: '1',
      role: 'user',
      onboarding_completed: true,
      email_verified_at: null,
    })
    expect(await authGuard({ path: '/tasks', meta: { requiresAuth: true, role: 'user' } })).toBe(
      '/verify-email',
    )
    expect(await authGuard({ path: '/verify-email', meta: { requiresAuth: true } })).toBe(true)
    authService.currentUser.mockResolvedValue({
      id: '1',
      role: 'user',
      onboarding_completed: false,
      email_verified_at: null,
    })
    expect(
      await authGuard({ path: '/onboarding', meta: { requiresAuth: true, role: 'user' } }),
    ).toBe(true)
  })
})
