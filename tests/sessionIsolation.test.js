import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../src/stores/authStore'
import { useTaskStore } from '../src/stores/taskStore'
import { useAdminStore } from '../src/stores/adminStore'
import { authService } from '../src/services/authService'
import { taskRepository } from '../src/repositories/taskRepository'
import { adminRepository } from '../src/repositories/adminRepository'
vi.mock('../src/services/authService', () => ({
  authService: { currentUser: vi.fn(), login: vi.fn(), logout: vi.fn() },
}))
vi.mock('../src/repositories/taskRepository', () => ({
  taskRepository: { list: vi.fn(), save: vi.fn(), exportData: vi.fn() },
}))
vi.mock('../src/repositories/adminRepository', () => ({
  adminRepository: { snapshot: vi.fn(), setStatus: vi.fn() },
}))
const deferred = () => {
  let resolve, reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
const user = { id: 'one', role: 'user', account_status: 'active' }
beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  useAuthStore().user = { ...user }
})
describe('session response isolation', () => {
  it('coalesces navigation checks, expires its cache and invalidates it across sessions', async () => {
    const auth = useAuthStore(),
      response = deferred()
    authService.currentUser.mockReturnValue(response.promise)
    const first = auth.ensureSession(),
      second = auth.ensureSession()
    expect(authService.currentUser).toHaveBeenCalledTimes(1)
    response.resolve({ ...user })
    await Promise.all([first, second])
    await auth.ensureSession()
    expect(authService.currentUser).toHaveBeenCalledTimes(1)
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 16000)
    authService.currentUser.mockResolvedValue({ ...user })
    await auth.ensureSession()
    expect(authService.currentUser).toHaveBeenCalledTimes(2)
    auth.user = null
    authService.currentUser.mockResolvedValue(null)
    await auth.ensureSession()
    expect(auth.user).toBeNull()
    expect(authService.currentUser).toHaveBeenCalledTimes(3)
    clock.mockRestore()
  })
  it('does not repeat a failed session request during a redirect to sign-in', async () => {
    const auth = useAuthStore()
    authService.currentUser.mockRejectedValue(new Error('Server unavailable'))
    await expect(auth.ensureSession()).rejects.toThrow('Server unavailable')
    await expect(auth.ensureSession()).rejects.toThrow('Server unavailable')
    expect(authService.currentUser).toHaveBeenCalledOnce()
    authService.login.mockResolvedValue({ ...user })
    await auth.run('login', {})
    expect(await auth.ensureSession()).toEqual(user)
  })
  it('does not restore an identity from a refresh completed after session expiration', async () => {
    const auth = useAuthStore(),
      response = deferred()
    authService.currentUser.mockReturnValue(response.promise)
    const pending = auth.run('currentUser')
    auth.user = null
    response.resolve({ ...user })
    await pending
    expect(auth.user).toBeNull()
  })
  it('does not let an old refresh undo a completed logout or overwrite a new sign-in', async () => {
    const auth = useAuthStore(),
      response = deferred()
    authService.currentUser.mockReturnValue(response.promise)
    const pending = auth.run('currentUser')
    await auth.run('logout')
    authService.login.mockResolvedValue({ ...user, name: 'New session' })
    await auth.run('login', {})
    response.resolve({ ...user, name: 'Old session' })
    await pending
    expect(auth.user.name).toBe('New session')
  })
  it('discards task snapshots from the previous session even for the same account', async () => {
    const auth = useAuthStore(),
      store = useTaskStore(),
      old = deferred()
    taskRepository.list.mockReturnValueOnce(old.promise)
    const pending = store.load()
    auth.user = null
    auth.user = { ...user }
    taskRepository.list.mockResolvedValueOnce({ tasks: [{ id: 'fresh' }], categories: [] })
    await store.load()
    old.resolve({ tasks: [{ id: 'stale' }], categories: [] })
    await pending
    expect(store.tasks.map((t) => t.id)).toEqual(['fresh'])
  })
  it('does not publish old errors or clear a newer task request loading state', async () => {
    const store = useTaskStore(),
      first = deferred(),
      second = deferred()
    taskRepository.list.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const a = store.load(),
      b = store.load()
    first.reject(new Error('Old failure'))
    await a
    expect(store.loading).toBe(true)
    expect(store.error).toBe('')
    second.resolve({ tasks: [], categories: [] })
    await b
    expect(store.loading).toBe(false)
  })
  it('does not refresh another session after a mutation finishes', async () => {
    const auth = useAuthStore(),
      store = useTaskStore()
    taskRepository.list.mockResolvedValue({ tasks: [], categories: [] })
    await store.load()
    const saved = deferred()
    taskRepository.save.mockReturnValue(saved.promise)
    const pending = store.mutate('save', {})
    auth.user = null
    auth.user = { ...user }
    saved.resolve()
    expect(await pending).toBe(false)
    expect(taskRepository.list).toHaveBeenCalledTimes(1)
  })
  it('rejects an export completed after the session changes', async () => {
    const auth = useAuthStore(),
      store = useTaskStore(),
      backup = deferred()
    taskRepository.exportData.mockReturnValue(backup.promise)
    const pending = store.exportData()
    auth.user = null
    backup.resolve('old private backup')
    await expect(pending).rejects.toThrow('session changed')
  })
  it('discards administrator metadata from an earlier session of the same admin', async () => {
    const auth = useAuthStore()
    auth.user = { id: 'admin', role: 'admin' }
    const store = useAdminStore(),
      response = deferred()
    adminRepository.snapshot.mockReturnValue(response.promise)
    const pending = store.run()
    auth.user = null
    auth.user = { id: 'admin', role: 'admin' }
    response.resolve({ users: [{ id: 'old metadata' }], events: [] })
    await pending
    expect(store.users).toEqual([])
  })
})
