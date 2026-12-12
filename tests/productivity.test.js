import { describe, expect, it } from 'vitest'
import {
  dayKey,
  queryTasks,
  summarize,
  taskBriefing,
  deriveNotifications,
  monthCells,
} from '../src/services/productivityService'
import { createTaskRepository } from '../src/repositories/taskRepository'
const now = new Date('2026-12-10T08:00:00Z')
const task = (id, patch = {}) => ({
  id,
  title: `Task ${id}`,
  description: '',
  priority: 'medium',
  category_id: null,
  status: 'pending',
  due_at: null,
  created_at: now.toISOString(),
  ...patch,
})
describe('organization queries', () => {
  it('combines search/status/category/priority filters without changing source', () => {
    const tasks = [
      task('a', {
        title: 'Report',
        description: 'Finance',
        priority: 'high',
        category_id: 'work',
        due_at: '2026-12-09T00:00:00Z',
      }),
      task('b', { title: 'Report', status: 'completed' }),
    ]
    const before = JSON.stringify(tasks)
    expect(
      queryTasks(
        tasks,
        { search: ' FINANCE ', status: 'overdue', priority: 'high', category: 'work' },
        now,
      ).map((t) => t.id),
    ).toEqual(['a'])
    expect(queryTasks(tasks, { category: 'none' }).map((t) => t.id)).toEqual(['b'])
    expect(JSON.stringify(tasks)).toBe(before)
  })
  it('sorts deadlines with unscheduled last and deterministic ID ties', () => {
    const tasks = [
      task('z'),
      task('b', { due_at: now.toISOString() }),
      task('a', { due_at: now.toISOString() }),
    ]
    expect(queryTasks(tasks).map((t) => t.id)).toEqual(['a', 'b', 'z'])
    expect(
      queryTasks([task('a', { priority: 'low' }), task('b', { priority: 'critical' })], {
        sort: 'priority',
      }).map((t) => t.id),
    ).toEqual(['b', 'a'])
  })
  it('sorts titles and creation times', () => {
    const tasks = [
      task('a', { title: 'Zulu', created_at: '2026-12-09T00:00:00Z' }),
      task('b', { title: 'Alpha' }),
    ]
    expect(queryTasks(tasks, { sort: 'title' })[0].id).toBe('b')
    expect(queryTasks(tasks, { sort: 'newest' })[0].id).toBe('b')
  })
})
describe('calendar and summaries', () => {
  it('maps day membership in the configured timezone', () => {
    expect(dayKey('2026-12-09T20:00:00Z', 'Asia/Manila')).toBe('2026-12-10')
    expect(dayKey('2026-12-10T01:00:00Z', 'America/Los_Angeles')).toBe('2026-12-09')
  })
  it('builds leap months and year boundaries', () => {
    expect(monthCells(2028, 1).filter(Boolean)).toHaveLength(29)
    expect(monthCells(2027, 1).filter(Boolean)).toHaveLength(28)
    expect(monthCells(2027, 0).filter(Boolean)[0]).toBe('2027-01-01')
    expect(monthCells(2026, 11)[0]).toBeNull()
  })
  it('derives consistent counts, completion and timezone today tasks', () => {
    const tasks = [
      task('a', { due_at: '2026-12-09T20:00:00Z', priority: 'critical' }),
      task('b', { status: 'completed' }),
      task('c'),
    ]
    const result = summarize(tasks, now, 'Asia/Manila')
    expect(result).toMatchObject({
      pending: 2,
      completed: 1,
      overdue: 1,
      completion: 33,
      total: 3,
      highToday: 1,
    })
    expect(result.today.map((t) => t.id)).toEqual(['a'])
    expect(taskBriefing(tasks, now, 'Asia/Manila')).toContain('1 overdue task needs')
    expect(summarize([], now, 'UTC').completion).toBe(0)
    expect(taskBriefing([], now, 'UTC')).toContain('workspace is clear')
  })
})
describe('deadline notifications', () => {
  it('uses an inclusive rolling 24h window and excludes completed/unscheduled/later tasks', () => {
    const tasks = [
      task('old', { due_at: '2026-12-09T08:00:00Z' }),
      task('edge', { due_at: '2026-12-11T08:00:00Z' }),
      task('later', { due_at: '2026-12-11T08:00:01Z' }),
      task('done', { status: 'completed', due_at: now.toISOString() }),
      task('none'),
    ]
    expect(deriveNotifications(tasks, now).map((n) => n.task_id)).toEqual(['old', 'edge'])
  })
  it('changes identity on deadline edits and transition to overdue', () => {
    const taskA = task('a', { due_at: now.toISOString() })
    const before = deriveNotifications([taskA], now)[0]
    expect(before.kind).toBe('upcoming')
    expect(deriveNotifications([taskA], new Date(now.getTime() + 1))[0].key).not.toBe(before.key)
    expect(
      deriveNotifications([{ ...taskA, due_at: '2026-12-10T09:00:00Z' }], now)[0].key,
    ).not.toBe(before.key)
    expect(deriveNotifications([{ ...taskA, status: 'completed' }], now)).toEqual([])
  })
})
function repoSetup() {
  const data = new Map(),
    storage = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, v),
      removeItem: (k) => data.delete(k),
    }
  return {
    repo: createTaskRepository(
      storage,
      async () => ({ id: 'one', role: 'user', account_status: 'active' }),
      () => now,
    ),
    storage,
    data,
  }
}
const input = {
  title: 'Report',
  description: '',
  priority: 'medium',
  category_id: 'work',
  progress_percentage: 0,
  estimated_minutes: null,
  due_at: now.toISOString(),
}
describe('category and read-state persistence', () => {
  it('renames/colors categories and rejects duplicates or invalid colors', async () => {
    const { repo } = repoSetup()
    const category = await repo.saveCategory({ name: ' Projects ', color: '#123456' })
    expect(category.name).toBe('Projects')
    await expect(repo.saveCategory({ name: 'projects', color: '#123456' })).rejects.toThrow(
      'already exists',
    )
    await expect(repo.saveCategory({ name: 'X', color: 'red' })).rejects.toThrow('color')
    await expect(repo.saveCategory({ name: ' ', color: '#123456' })).rejects.toThrow('1–60')
    await repo.saveCategory({ name: 'Renamed', color: '#abcdef' }, category.id)
    expect((await repo.list()).categories.find((c) => c.id === category.id).color).toBe('#abcdef')
  })
  it('category deletion keeps and unassigns tasks in the same saved envelope', async () => {
    const { repo } = repoSetup(),
      created = await repo.save(input)
    await repo.removeCategory('work')
    const data = await repo.list()
    expect(data.tasks).toHaveLength(1)
    expect(data.tasks[0].id).toBe(created.id)
    expect(data.tasks[0].category_id).toBeNull()
    expect(data.categories.some((c) => c.id === 'work')).toBe(false)
    await expect(repo.save({ ...created, title: 'Stale' }, created.id)).rejects.toThrow('changed')
  })
  it('failed category removal cannot partially unassign tasks', async () => {
    const s = repoSetup()
    await s.repo.save(input)
    const before = await s.repo.exportData()
    s.storage.setItem = () => {
      throw new Error('quota')
    }
    await expect(s.repo.removeCategory('work')).rejects.toThrow('could not be saved')
    expect(await s.repo.exportData()).toBe(before)
  })
  it('preserves old schema-1 tasks while persisting read/unread state', async () => {
    const { repo } = repoSetup()
    const created = await repo.save(input),
      key = deriveNotifications([created], now)[0].key
    await repo.markNotification(key)
    expect((await repo.list()).notification_reads[key]).toBe(now.toISOString())
    await repo.markNotification(key, false)
    expect((await repo.list()).notification_reads[key]).toBeUndefined()
    expect((await repo.list()).tasks).toHaveLength(1)
  })
})
