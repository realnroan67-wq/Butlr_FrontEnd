import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { normalizeTask, isOverdue, fromLocalInput, toLocalInput } from '../src/services/taskService'
import { createTaskRepository } from '../src/repositories/taskRepository'
import TaskForm from '../src/components/tasks/TaskForm.vue'
const now = new Date('2026-12-10T08:00:00Z')
const input = {
  title: 'Write report',
  description: 'Actual work',
  priority: 'high',
  category_id: null,
  due_at: null,
  estimated_minutes: 30,
  progress_percentage: 0,
}
const user = { id: 'one', role: 'user', account_status: 'active' }
function setup() {
  const data = new Map()
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  }
  let identity = user
  let clock = now
  return {
    data,
    storage,
    repo: createTaskRepository(
      storage,
      async () => identity,
      () => clock,
    ),
    setUser: (value) => {
      identity = value
    },
    setClock: (value) => {
      clock = value
    },
  }
}
describe('task domain', () => {
  it('completes, preserves completion on edits, lowers progress and explicitly reopens', () => {
    const completed = normalizeTask({ ...input, progress_percentage: 100 }, null, user.id, now)
    expect(completed.status).toBe('completed')
    expect(completed.completed_at).toBe(now.toISOString())
    const edited = normalizeTask(
      { ...completed, title: 'Renamed' },
      completed,
      user.id,
      new Date('2026-12-11'),
    )
    expect(edited.completed_at).toBe(completed.completed_at)
    const partial = normalizeTask({ ...edited, progress_percentage: 99 }, edited, user.id, now)
    expect(partial.status).toBe('pending')
    expect(partial.completed_at).toBeNull()
    expect(
      normalizeTask({ ...edited, progress_percentage: 0 }, edited, user.id, now)
        .progress_percentage,
    ).toBe(0)
  })
  it.each([
    { title: ' ' },
    { title: 'x'.repeat(201) },
    { description: 'x'.repeat(5001) },
    { priority: 'urgent' },
    { progress_percentage: 101 },
    { progress_percentage: 1.5 },
    { estimated_minutes: 0 },
    { estimated_minutes: 525601 },
    { due_at: 'nope' },
  ])('rejects invalid task %j', (patch) => {
    expect(() => normalizeTask({ ...input, ...patch }, null, user.id, now)).toThrow()
  })
  it('derives overdue at strict deadline boundaries', () => {
    const task = { ...input, status: 'pending', due_at: now.toISOString() }
    expect(isOverdue(task, now)).toBe(false)
    expect(isOverdue(task, new Date(now.getTime() + 1))).toBe(true)
    expect(isOverdue({ ...task, status: 'completed' }, new Date(now.getTime() + 1))).toBe(false)
    expect(isOverdue({ ...task, due_at: null }, now)).toBe(false)
  })
  it('round trips local deadlines and rejects impossible input', () => {
    expect(toLocalInput(fromLocalInput('2026-12-10T16:30'))).toBe('2026-12-10T16:30')
    expect(fromLocalInput('')).toBeNull()
    expect(() => fromLocalInput('2026-02-30T10:00')).toThrow()
  })
})
describe('versioned task repository', () => {
  it('persists CRUD across provider instances with stable IDs and owner assignment', async () => {
    const { repo, storage } = setup()
    const task = await repo.save({ ...input, user_id: 'evil', status: 'completed' })
    expect(task.user_id).toBe('one')
    expect(task.status).toBe('pending')
    const reloaded = createTaskRepository(storage, async () => user)
    expect((await reloaded.list()).tasks[0].id).toBe(task.id)
    const edited = await repo.save({ ...task, title: 'New title', category_id: 'work' }, task.id)
    expect(edited.category_id).toBe('work')
    await repo.remove(task.id)
    expect((await repo.list()).tasks).toEqual([])
  })
  it('separates accounts and rejects admin, suspended and missing identities', async () => {
    const s = setup()
    const task = await s.repo.save(input)
    s.setUser({ ...user, id: 'two' })
    expect((await s.repo.list()).tasks).toEqual([])
    await expect(s.repo.remove(task.id)).rejects.toThrow('not found')
    await expect(s.repo.save({ ...input, category_id: 'foreign' })).rejects.toThrow('category')
    for (const identity of [
      null,
      { ...user, role: 'admin' },
      { ...user, account_status: 'suspended' },
    ]) {
      s.setUser(identity)
      await expect(s.repo.list()).rejects.toThrow('active ordinary')
    }
  })
  it.each([
    'broken',
    JSON.stringify({ schema_version: 2 }),
    JSON.stringify({ schema_version: 1, user_id: 'wrong', data: { tasks: [], categories: [] } }),
  ])('preserves unsupported/corrupt data for backup: %s', async (raw) => {
    const s = setup()
    s.data.set('butlr:v1:users:one', raw)
    await expect(s.repo.list()).rejects.toThrow('unsupported')
    await expect(s.repo.save(input)).rejects.toThrow('unsupported')
    expect(await s.repo.exportData()).toBe(raw)
    await s.repo.reset()
    expect((await s.repo.list()).tasks).toEqual([])
  })
  it('rejects corrupt task invariants without replacing saved data', async () => {
    const s = setup()
    await s.repo.save(input)
    const key = 'butlr:v1:users:one',
      envelope = JSON.parse(s.data.get(key))
    envelope.data.tasks[0].status = 'completed'
    s.data.set(key, JSON.stringify(envelope))
    await expect(s.repo.list()).rejects.toThrow('damaged')
  })
  it('does not claim persistence when quota fails', async () => {
    const s = setup()
    await s.repo.save(input)
    const before = await s.repo.exportData()
    s.storage.setItem = () => {
      throw new Error('quota')
    }
    await expect(s.repo.save({ ...input, title: 'Not saved' })).rejects.toThrow(
      'could not be saved',
    )
    expect(await s.repo.exportData()).toBe(before)
  })
  it('rejects edits from a stale editor', async () => {
    const s = setup(),
      task = await s.repo.save(input)
    s.setClock(new Date(now.getTime() + 1000))
    await s.repo.save({ ...task, title: 'Other tab' }, task.id)
    await expect(s.repo.save({ ...task, title: 'Stale' }, task.id)).rejects.toThrow('changed since')
  })
  it('reset never deletes another account or profile metadata', async () => {
    const s = setup()
    await s.repo.save(input)
    s.data.set('butlr:auth:v1', 'profile')
    s.data.set('butlr:v1:users:two', 'other')
    await s.repo.reset()
    expect(s.data.get('butlr:auth:v1')).toBe('profile')
    expect(s.data.get('butlr:v1:users:two')).toBe('other')
  })
})
describe('task form', () => {
  it('preserves completion when changing an unrelated field', async () => {
    const task = normalizeTask({ ...input, progress_percentage: 100 }, null, user.id, now)
    const wrapper = mount(TaskForm, { props: { task } })
    await wrapper.get('input').setValue('Revised title')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')[0][0].progress_percentage).toBe(100)
  })
})
