import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import {
  readAvatarFile,
  validateAvatarReference,
  MAX_AVATAR_BYTES,
} from '../src/services/avatarService'
import { createAuthRepository } from '../src/repositories/authRepository'
import { createTaskRepository } from '../src/repositories/taskRepository'
import ButlerAvatar from '../src/components/butler/ButlerAvatar.vue'
export const pixel =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
const file = { type: 'image/png', size: 68 }
function memory() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    values,
  }
}
describe('avatar validation and fallback', () => {
  it('accepts a supported local image after decoding', async () => {
    const decode = vi.fn(async () => ({ width: 1, height: 1 }))
    expect(await readAvatarFile(file, async () => pixel, decode)).toBe(pixel)
    expect(decode).toHaveBeenCalledWith(pixel)
  })
  it.each([
    { type: 'image/svg+xml', size: 20 },
    { type: 'image/png', size: MAX_AVATAR_BYTES + 1 },
    { type: 'image/jpeg', size: 0 },
  ])('rejects unsupported or oversized files before reading: %j', async (input) => {
    const read = vi.fn()
    await expect(readAvatarFile(input, read)).rejects.toThrow()
    expect(read).not.toHaveBeenCalled()
  })
  it('rejects spoofed signatures and remote image references', () => {
    for (const value of [
      'https://example.test/tracker.png',
      'data:image/svg+xml;base64,PHN2Zy8+',
      'data:image/png;base64,SGVsbG8=',
    ])
      expect(() => validateAvatarReference(value)).toThrow()
  })
  it('reports file read, decode and excessive dimension failures', async () => {
    await expect(
      readAvatarFile(file, async () => {
        throw new Error('read failed')
      }),
    ).rejects.toThrow('read failed')
    await expect(
      readAvatarFile(
        file,
        async () => pixel,
        async () => {
          throw new Error('decode failed')
        },
      ),
    ).rejects.toThrow('decode failed')
    await expect(
      readAvatarFile(
        file,
        async () => pixel,
        async () => ({ width: 5000, height: 1 }),
      ),
    ).rejects.toThrow('4096')
  })
  it('uses original avatar for remote or broken images and recovers on replacement', async () => {
    const wrapper = mount(ButlerAvatar, { props: { src: 'https://example.test/image.png' } })
    expect(wrapper.get('img').attributes('src')).toBe('/images/butler.svg')
    await wrapper.setProps({ src: pixel })
    expect(wrapper.get('img').attributes('src')).toBe(pixel)
    await wrapper.get('img').trigger('error')
    expect(wrapper.get('img').attributes('src')).toBe('/images/butler.svg')
    await wrapper.setProps({ src: null })
    expect(wrapper.get('img').attributes('src')).toBe('/images/butler.svg')
  })
})
describe('personal preference persistence', () => {
  const login = { email: 'user@butlr.test', password: 'DemoOnly123!' }
  it('preserves theme through onboarding edits, scopes it by account and ignores role injection', async () => {
    const local = memory(),
      session = memory(),
      repo = createAuthRepository(local, session)
    await repo.login(login)
    await repo.updateProfile({
      name: 'Alex',
      assistant_name: 'Alfred',
      avatar_reference: pixel,
      theme: 'dark',
      role: 'admin',
    })
    await repo.updateProfile({ name: 'Alex', assistant_name: 'Alfred', avatar_reference: pixel })
    expect((await repo.currentUser()).theme).toBe('dark')
    expect((await repo.currentUser()).role).toBe('user')
    await repo.logout()
    await repo.login({ ...login, email: 'admin@butlr.test' })
    expect((await repo.currentUser()).theme).toBeUndefined()
    await expect(repo.updateProfile({ name: 'Admin' })).rejects.toThrow('ordinary')
    await repo.logout()
    await repo.login(login)
    expect((await repo.currentUser()).avatar_reference).toBe(pixel)
  })
  it('rejects invalid preferences and preserves saved profile on storage quota failure', async () => {
    const local = memory(),
      repo = createAuthRepository(local, memory())
    await repo.login(login)
    await repo.updateProfile({ name: 'Saved', assistant_name: 'Butler', theme: 'light' })
    const before = local.getItem('butlr:auth:v1')
    await expect(
      repo.updateProfile({ name: 'X', assistant_name: 'Butler', theme: 'unsupported' }),
    ).rejects.toThrow('appearance')
    await expect(
      repo.updateProfile({ name: 'X', avatar_reference: 'data:image/svg+xml;base64,PHN2Zy8+' }),
    ).rejects.toThrow('JPEG')
    local.setItem = () => {
      throw new Error('quota')
    }
    await expect(
      repo.updateProfile({ name: 'Unsaved', assistant_name: 'Butler', theme: 'dark' }),
    ).rejects.toThrow('Could not save')
    expect(local.getItem('butlr:auth:v1')).toBe(before)
  })
  it('reset preserves profile, appearance, audit and other accounts; defaults reload', async () => {
    const local = memory(),
      repo = createAuthRepository(local, memory())
    await repo.login(login)
    await repo.updateProfile({
      name: 'Alex',
      assistant_name: 'Alfred',
      theme: 'dark',
      avatar_reference: pixel,
    })
    const tasks = createTaskRepository(local, () => repo.currentUser())
    await tasks.save({
      title: 'Reset fixture',
      description: '',
      priority: 'medium',
      progress_percentage: 0,
      due_at: null,
      category_id: 'work',
      estimated_minutes: null,
    })
    const profile = local.getItem('butlr:auth:v1')
    local.setItem('butlr:v1:users:other', 'other data')
    await tasks.reset()
    expect((await tasks.list()).tasks).toEqual([])
    expect((await tasks.list()).categories).toHaveLength(3)
    expect(local.getItem('butlr:auth:v1')).toBe(profile)
    expect(local.getItem('butlr:v1:users:other')).toBe('other data')
  })
})
