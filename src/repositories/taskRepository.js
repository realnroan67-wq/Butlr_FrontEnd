import { httpMode } from '../constants/persistence'
import { createHttpTaskRepository } from './httpRepositories'
import { authRepository } from './authRepository'
import { normalizeTask } from '../services/taskService'

export function createTaskRepository(storage, currentUser, clock = () => new Date()) {
  const owner = async () => {
    const user = await currentUser()
    if (!user || user.role !== 'user' || user.account_status !== 'active')
      throw new Error('An active ordinary demo account is required.')
    return user
  }
  const key = (user) => `butlr:v1:users:${user.id}`
  function read(user) {
    let raw
    try {
      raw = storage.getItem(key(user))
    } catch {
      throw new Error('Browser storage is unavailable. Allow storage and retry.')
    }
    if (raw === null)
      return {
        raw,
        envelope: {
          schema_version: 1,
          user_id: user.id,
          data: {
            tasks: [],
            categories: [
              { id: 'personal', user_id: user.id, name: 'Personal', color: '#7463b7' },
              { id: 'work', user_id: user.id, name: 'Work', color: '#39785b' },
              { id: 'study', user_id: user.id, name: 'Study', color: '#81621d' },
            ],
          },
          updated_at: clock().toISOString(),
        },
      }
    try {
      const envelope = JSON.parse(raw)
      if (
        envelope.schema_version !== 1 ||
        envelope.user_id !== user.id ||
        !Array.isArray(envelope.data?.tasks) ||
        !Array.isArray(envelope.data?.categories)
      )
        throw new Error()
      const ids = new Set()
      const categoryNames = new Set()
      for (const category of envelope.data.categories) {
        if (
          !category ||
          typeof category.id !== 'string' ||
          category.user_id !== user.id ||
          typeof category.name !== 'string' ||
          !category.name.trim() ||
          category.name.length > 60 ||
          categoryNames.has(category.name.trim().toLowerCase()) ||
          !/^#[0-9a-f]{6}$/i.test(category.color) ||
          ids.has(category.id)
        )
          throw new Error()
        ids.add(category.id)
        categoryNames.add(category.name.trim().toLowerCase())
      }
      const taskIds = new Set()
      if (
        envelope.data.notification_reads !== undefined &&
        (typeof envelope.data.notification_reads !== 'object' ||
          envelope.data.notification_reads === null ||
          Array.isArray(envelope.data.notification_reads) ||
          !Object.values(envelope.data.notification_reads).every(
            (value) => typeof value === 'string' && Number.isFinite(Date.parse(value)),
          ))
      )
        throw new Error()
      for (const task of envelope.data.tasks) {
        if (
          !task ||
          typeof task.id !== 'string' ||
          taskIds.has(task.id) ||
          task.user_id !== user.id ||
          !Number.isFinite(Date.parse(task.created_at)) ||
          !Number.isFinite(Date.parse(task.updated_at)) ||
          (task.category_id !== null && !ids.has(task.category_id))
        )
          throw new Error()
        if (
          typeof task.progress_percentage !== 'number' ||
          (task.estimated_minutes !== null && typeof task.estimated_minutes !== 'number')
        )
          throw new Error()
        const checked = normalizeTask(task, task, user.id, clock())
        if (
          checked.status !== task.status ||
          (task.status === 'completed'
            ? !Number.isFinite(Date.parse(task.completed_at))
            : task.completed_at !== null)
        )
          throw new Error()
        taskIds.add(task.id)
      }
      return { raw, envelope }
    } catch {
      throw new Error(
        'Task data is damaged or uses an unsupported schema. Export a backup before choosing Reset task data. Nothing was overwritten.',
      )
    }
  }
  function write(user, snapshot, envelope) {
    try {
      if (storage.getItem(key(user)) !== snapshot.raw) throw new Error('conflict')
      storage.setItem(key(user), JSON.stringify({ ...envelope, updated_at: clock().toISOString() }))
    } catch (error) {
      if (error.message === 'conflict')
        throw new Error('Task data changed in another tab. Reload tasks and try again.')
      throw new Error(
        'Tasks could not be saved. Check browser storage permissions or free space, then retry. Your saved data was not changed.',
      )
    }
  }
  return {
    async saveCategory(input, id = null) {
      const user = await owner(),
        snapshot = read(user),
        categories = snapshot.envelope.data.categories
      const name = input.name?.trim()
      if (!name || name.length > 60) throw new Error('Category name must contain 1–60 characters.')
      if (!/^#[0-9a-f]{6}$/i.test(input.color)) throw new Error('Choose a valid category color.')
      if (categories.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase()))
        throw new Error('A category with that name already exists.')
      const previous = id ? categories.find((c) => c.id === id) : null
      if (id && !previous) throw new Error('Category not found in this account.')
      const timestamp = clock().toISOString()
      const category = {
        id: previous?.id || crypto.randomUUID(),
        user_id: user.id,
        name,
        color: input.color,
        created_at: previous?.created_at || timestamp,
        updated_at: timestamp,
      }
      snapshot.envelope.data.categories = id
        ? categories.map((c) => (c.id === id ? category : c))
        : [...categories, category]
      write(user, snapshot, snapshot.envelope)
      return category
    },
    async removeCategory(id) {
      const user = await owner(),
        snapshot = read(user)
      if (!snapshot.envelope.data.categories.some((c) => c.id === id))
        throw new Error('Category not found in this account.')
      // BUSINESS RULE: Atomic envelope write unassigns related tasks; never delete tasks.
      snapshot.envelope.data.tasks = snapshot.envelope.data.tasks.map((task) =>
        task.category_id === id
          ? normalizeTask({ ...task, category_id: null }, task, user.id, clock())
          : task,
      )
      snapshot.envelope.data.categories = snapshot.envelope.data.categories.filter(
        (c) => c.id !== id,
      )
      write(user, snapshot, snapshot.envelope)
    },
    async markNotification(key, readState = true) {
      const user = await owner(),
        snapshot = read(user)
      if (typeof key !== 'string' || key.length > 300) throw new Error('Invalid notification key.')
      if (
        !snapshot.envelope.data.tasks.some(
          (task) =>
            task.due_at &&
            task.status !== 'completed' &&
            ['upcoming', 'overdue'].some((kind) => key === `${task.id}:${task.due_at}:${kind}`),
        )
      )
        throw new Error('This notification changed. Reload notifications and try again.')
      const reads = { ...(snapshot.envelope.data.notification_reads || {}) }
      if (readState) reads[key] = clock().toISOString()
      else delete reads[key]
      snapshot.envelope.data.notification_reads = reads
      write(user, snapshot, snapshot.envelope)
    },
    async list() {
      const user = await owner()
      return structuredClone(read(user).envelope.data)
    },
    async save(input, id = null) {
      const user = await owner()
      const snapshot = read(user)
      const tasks = snapshot.envelope.data.tasks
      const previous = id ? tasks.find((t) => t.id === id) : null
      if (id && !previous) throw new Error('Task not found in this account.')
      if (previous && input.updated_at !== previous.updated_at)
        throw new Error(
          'This task changed since it was opened. Reload tasks and reopen the editor.',
        )
      if (
        input.category_id &&
        !snapshot.envelope.data.categories.some((c) => c.id === input.category_id)
      )
        throw new Error('Choose a category belonging to this account.')
      const task = normalizeTask(input, previous, user.id, clock())
      snapshot.envelope.data.tasks = previous
        ? tasks.map((t) => (t.id === id ? task : t))
        : [...tasks, task]
      write(user, snapshot, snapshot.envelope)
      return task
    },
    async remove(id) {
      const user = await owner()
      const snapshot = read(user)
      if (!snapshot.envelope.data.tasks.some((t) => t.id === id))
        throw new Error('Task not found in this account.')
      snapshot.envelope.data.tasks = snapshot.envelope.data.tasks.filter((t) => t.id !== id)
      write(user, snapshot, snapshot.envelope)
    },
    async exportData() {
      const user = await owner()
      return storage.getItem(key(user)) ?? JSON.stringify(read(user).envelope)
    },
    async reset() {
      const user = await owner()
      // GUARDRAIL: Explicit UI confirmation required; clear only this user's task
      // envelope. Authentication/profile preferences live in a different provider.
      storage.removeItem(key(user))
    },
  }
}
const storage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
}
const demoTaskRepository = createTaskRepository(storage, () => authRepository.currentUser())

export const taskRepository = httpMode
  ? createHttpTaskRepository(authRepository)
  : demoTaskRepository
