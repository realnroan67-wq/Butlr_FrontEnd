import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createAuthRepository } from '../src/repositories/authRepository'
import { authGuard } from '../src/router'
const memory = () => {
  const values = new Map()
  return {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
    values,
  }
}
let local, session, repository
beforeEach(() => {
  local = memory()
  session = memory()
  repository = createAuthRepository(local, session)
  setActivePinia(createPinia())
  Object.defineProperty(window, 'localStorage', { configurable: true, value: memory() })
  Object.defineProperty(window, 'sessionStorage', { configurable: true, value: memory() })
})
const input = {
  name: 'Test User',
  email: 'new@butlr.test',
  password: 'Fictional123!',
  password_confirmation: 'Fictional123!',
}
describe('mock authentication', () => {
  it('ignores registration privilege fields and never saves passwords', async () => {
    const user = await repository.register({ ...input, role: 'admin', account_status: 'suspended' })
    expect(user.role).toBe('user')
    expect(user.account_status).toBe('active')
    expect(JSON.stringify([...local.values])).not.toContain(input.password)
    expect(JSON.stringify([...session.values])).not.toContain(input.password)
    expect((await repository.currentUser()).id).toBe(user.id)
  })
  it('normalizes email and rejects duplicates and mismatched confirmation', async () => {
    await repository.register({ ...input, email: ' NEW@butlr.test ' })
    await expect(repository.register(input)).rejects.toThrow('already exists')
    await expect(repository.register({ ...input, password_confirmation: 'wrong' })).rejects.toThrow(
      'match',
    )
  })
  it('uses session identity by default and switches to remember-me without leaving stale IDs', async () => {
    await repository.login({ email: 'user@butlr.test', password: 'anything123' })
    expect(session.getItem('butlr:session:v1')).toBe('demo-user')
    await repository.login({ email: 'admin@butlr.test', password: 'anything123', remember: true })
    expect(session.getItem('butlr:session:v1')).toBeNull()
    expect((await createAuthRepository(local, memory()).currentUser()).role).toBe('admin')
    await repository.logout()
    expect(await repository.currentUser()).toBeNull()
  })
  it('refuses missing and suspended accounts', async () => {
    await expect(repository.login({ ...input, email: 'missing@butlr.test' })).rejects.toThrow(
      'unavailable',
    )
    local.setItem(
      'butlr:auth:v1',
      JSON.stringify({
        schema_version: 1,
        users: [
          {
            id: 's',
            name: 'Suspended',
            email: input.email,
            role: 'user',
            account_status: 'suspended',
          },
        ],
      }),
    )
    await expect(repository.login(input)).rejects.toThrow('unavailable')
  })
  it('keeps reset intent expiring and single-use without writing credentials', async () => {
    let clock = 0
    const repo = createAuthRepository(local, session, () => clock)
    await repo.requestReset(input.email)
    clock = 600001
    await expect(repo.resetPassword(input)).rejects.toThrow('expired')
    await repo.requestReset(input.email)
    await repo.resetPassword(input)
    await expect(repo.resetPassword(input)).rejects.toThrow('unavailable')
    expect(local.values.size).toBe(0)
  })
  it('reports corrupt data and quota failure without overwriting data', async () => {
    local.setItem('butlr:auth:v1', 'broken')
    await expect(repository.register(input)).rejects.toThrow('damaged')
    expect(local.getItem('butlr:auth:v1')).toBe('broken')
    local.removeItem('butlr:auth:v1')
    local.setItem = () => {
      throw new Error('quota')
    }
    await expect(repository.register(input)).rejects.toThrow('Could not save')
  })
  it('persists onboarding using only permitted profile fields', async () => {
    await repository.register(input)
    await repository.updateProfile({
      name: 'Alex',
      assistant_name: 'Alfred',
      role: 'admin',
      onboarding_completed: true,
    })
    const user = await repository.currentUser()
    expect(user.name).toBe('Alex')
    expect(user.role).toBe('user')
    expect(user.onboarding_completed).toBe(true)
  })
  it('redirects guests and prevents access across roles', async () => {
    expect(await authGuard({ path: '/tasks', meta: { requiresAuth: true, role: 'user' } })).toBe(
      '/login',
    )
    window.sessionStorage.setItem('butlr:session:v1', 'demo-user')
    expect(
      await authGuard({ path: '/admin/dashboard', meta: { requiresAuth: true, role: 'admin' } }),
    ).toBe('/unauthorized')
    expect(await authGuard({ path: '/login', meta: { guest: true } })).toBe('/dashboard')
    window.sessionStorage.setItem('butlr:session:v1', 'demo-admin')
    expect(await authGuard({ path: '/tasks', meta: { requiresAuth: true, role: 'user' } })).toBe(
      '/unauthorized',
    )
  })
})
