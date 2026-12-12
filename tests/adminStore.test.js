import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAdminStore } from '../src/stores/adminStore'
import { useAuthStore } from '../src/stores/authStore'
import { adminRepository } from '../src/repositories/adminRepository'
vi.mock('../src/repositories/adminRepository', () => ({
  adminRepository: { snapshot: vi.fn(), setStatus: vi.fn() },
}))
beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  useAuthStore().user = { id: 'admin', role: 'admin' }
})
describe('administration store', () => {
  it('preserves last saved status on failure and clears pending state', async () => {
    adminRepository.snapshot.mockResolvedValue({
      users: [{ id: 'one', account_status: 'active' }],
      events: [],
    })
    const store = useAdminStore()
    await store.run()
    adminRepository.setStatus.mockRejectedValue(new Error('Storage full'))
    expect(await store.run({ id: 'one', status: 'suspended' })).toBe(false)
    expect(store.users[0].account_status).toBe('active')
    expect(store.error).toBe('Storage full')
    expect(store.loading).toBe(false)
  })
  it('discards responses and clears metadata when identity changes', async () => {
    let resolve
    adminRepository.snapshot.mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const store = useAdminStore(),
      pending = store.run()
    useAuthStore().user = { id: 'ordinary', role: 'user' }
    resolve({ users: [{ id: 'private-account-metadata' }], events: [] })
    await pending
    expect(store.users).toEqual([])
    expect(store.events).toEqual([])
    expect(await store.run()).toBe(false)
  })
})
