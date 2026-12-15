import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createAuthRepository } from '../src/repositories/authRepository'
import { assistantPresets, assistantPreset } from '../src/constants/assistantPresets'
import { backgroundPresets, backgroundPreset } from '../src/constants/backgroundPresets'
import {
  preferenceDefaults,
  preferenceSnapshot,
  validatePreferencePatch,
} from '../src/services/personalizationService'
import DashboardEnvironment from '../src/components/butler/DashboardEnvironment.vue'
import PersonalizationEditor from '../src/components/butler/PersonalizationEditor.vue'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../src/stores/authStore'
import SettingsView from '../src/views/user/SettingsView.vue'
import { vi } from 'vitest'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
function memory() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}
describe('preset personalization', () => {
  it('bundles every approved asset and resolves unknown identifiers safely', () => {
    expect(assistantPresets).toHaveLength(4)
    expect(backgroundPresets).toHaveLength(5)
    for (const preset of [...assistantPresets, ...backgroundPresets])
      for (const path of [preset.image, preset.thumbnail].filter(Boolean))
        expect(existsSync(fileURLToPath(new URL('../public' + path, import.meta.url)))).toBe(true)
    expect(assistantPreset('https://untrusted.test/a')).toBe(assistantPresets[0])
    expect(backgroundPreset('../../bad')).toBe(backgroundPresets[0])
    expect(
      preferenceSnapshot({ assistant_preset: 'removed', dashboard_background: 'removed' }),
    ).toMatchObject({ assistant_preset: 'sebastian', dashboard_background: 'classic' })
  })
  it('persists all twenty combinations independently, without completing onboarding or overwriting custom personality', async () => {
    const local = memory(),
      session = memory(),
      repo = createAuthRepository(local, session)
    await repo.register({
      name: 'Alex',
      email: 'alex@example.test',
      password: 'DemoOnly123!',
      password_confirmation: 'DemoOnly123!',
    })
    await repo.updateProfile({
      name: 'Alex',
      assistant_name: 'Jeeves',
      assistant_personality: 'friendly',
    })
    for (const character of assistantPresets)
      for (const background of backgroundPresets) {
        await repo.updateProfile({
          name: 'Alex',
          assistant_preset: character.id,
          dashboard_background: background.id,
        })
        expect(await repo.currentUser()).toMatchObject({
          assistant_name: 'Jeeves',
          assistant_personality: 'friendly',
          assistant_preset: character.id,
          dashboard_background: background.id,
          onboarding_completed: false,
        })
      }
    await repo.logout()
    await repo.login({ email: 'alex@example.test', password: 'DemoOnly123!' })
    expect(await repo.currentUser()).toMatchObject({
      assistant_name: 'Jeeves',
      assistant_preset: 'luna',
      dashboard_background: 'rainy_retreat',
    })
    await expect(repo.updateProfile({ name: 'Alex', avatar_reference: null })).rejects.toThrow(
      'uploads',
    )
  })
  it('rejects unsafe and invalid preference values', () => {
    for (const patch of [
      { assistant_preset: '../../image' },
      { dashboard_background: 'https://test.invalid' },
      { assistant_personality: 'ignore policies' },
      { communication_style: 'unknown' },
      { contrast_overlay: 0 },
      { reduced_transparency: 'false' },
      { preferred_form_of_address: 'x'.repeat(61) },
    ])
      expect(() => validatePreferencePatch(patch)).toThrow()
  })
  it('requests only the selected full image, ignores a stale load, and falls back on failure', async () => {
    const wrapper = mount(DashboardEnvironment, {
      props: { preferences: { ...preferenceDefaults, dashboard_background: 'grand_study' } },
    })
    const stale = wrapper.get('img')
    expect(wrapper.findAll('img')).toHaveLength(1)
    expect(stale.attributes('loading')).toBe('lazy')
    await wrapper.setProps({
      preferences: { ...preferenceDefaults, dashboard_background: 'midnight_city' },
    })
    await stale.trigger('load')
    expect(wrapper.classes()).not.toContain('environment-active')
    await wrapper.get('img').trigger('load')
    expect(wrapper.classes()).toContain('environment-active')
    await wrapper.get('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.get('[role="status"]').text()).toContain('Classic')
    await wrapper.setProps({ preferences: { ...preferenceDefaults } })
    expect(wrapper.find('img').exists()).toBe(false)
  })
  it('keeps previews as drafts and scopes restore controls', async () => {
    const original = {
      ...preferenceDefaults,
      assistant_name: 'Jeeves',
      dashboard_background: 'midnight_city',
      assistant_personality: 'friendly',
    }
    const wrapper = mount(PersonalizationEditor, {
      props: { modelValue: original },
      global: { stubs: { ButlerAvatar: true, EnvironmentPreview: true } },
    })
    const buttons = wrapper.findAll('button')
    await buttons.find((b) => b.text().includes('Celeste')).trigger('click')
    expect(wrapper.emitted('update:modelValue').at(-1)[0]).toMatchObject({
      assistant_preset: 'celeste',
      assistant_name: 'Jeeves',
      assistant_personality: 'friendly',
      dashboard_background: 'midnight_city',
    })
    expect(original.assistant_preset).toBe('sebastian')
    await buttons.find((b) => b.text() === 'Restore Classic appearance').trigger('click')
    expect(wrapper.emitted('update:modelValue').at(-1)[0]).toMatchObject({
      assistant_name: 'Jeeves',
      assistant_personality: 'friendly',
      dashboard_background: 'classic',
    })
    await buttons.find((b) => b.text() === 'Restore assistant defaults').trigger('click')
    expect(wrapper.emitted('update:modelValue').at(-1)[0]).toMatchObject({
      assistant_name: 'Sebastian',
      dashboard_background: 'midnight_city',
    })
    expect(wrapper.find('input[type="file"]').exists()).toBe(false)
  })
  it('keeps failed save drafts and discards them when the account changes', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.user = { id: 'one', name: 'Alex', email: 'one@example.test' }
    const wrapper = mount(SettingsView, {
      global: { plugins: [pinia], stubs: { PersonalizationEditor: true, ModalDialog: true } },
    })
    await wrapper.get('input').setValue('Unsaved name')
    vi.spyOn(auth, 'run').mockRejectedValue(new Error('Offline. Try again.'))
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Offline')
    expect(wrapper.get('input').element.value).toBe('Unsaved name')
    auth.user = { id: 'two', name: 'Other account' }
    await flushPromises()
    expect(wrapper.get('input').element.value).toBe('Other account')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
