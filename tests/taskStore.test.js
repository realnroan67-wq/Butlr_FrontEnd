import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../src/stores/authStore'
import { useTaskStore } from '../src/stores/taskStore'
import { taskRepository } from '../src/repositories/taskRepository'
vi.mock('../src/repositories/taskRepository', () => ({
  taskRepository: { list: vi.fn(), save: vi.fn() },
}))
beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  useAuthStore().user = { id: 'one' }
})
describe('task store failure behavior', () => {
  it('discards a response when the identity changes during loading', async () => {
    let resolve
    taskRepository.list.mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const store = useTaskStore()
    const pending = store.load()
    useAuthStore().user = { id: 'two' }
    resolve({ tasks: [{ id: 'old-account-task' }], categories: [] })
    await pending
    expect(store.tasks).toEqual([])
    expect(store.ownerId).toBeNull()
  })
  it('keeps saved UI state when persistence rejects a mutation', async () => {
    const store = useTaskStore(),
      task = { id: 'a', title: 'Saved' }
    taskRepository.list.mockResolvedValue({ tasks: [task], categories: [] })
    await store.load()
    taskRepository.save.mockRejectedValue(new Error('Quota exceeded'))
    expect(await store.mutate('save', { title: 'Unsaved' })).toBe(false)
    expect(store.tasks[0].title).toBe('Saved')
    expect(store.error).toBe('Quota exceeded')
    expect(store.loading).toBe(false)
  })
  it('refuses stale account writes before reaching the repository', async () => {
    const store = useTaskStore()
    taskRepository.list.mockResolvedValue({ tasks: [], categories: [] })
    await store.load()
    useAuthStore().user = { id: 'two' }
    expect(await store.mutate('save', {})).toBe(false)
    expect(taskRepository.save).not.toHaveBeenCalled()
  })
})
