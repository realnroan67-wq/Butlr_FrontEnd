import { isOverdue, priorities } from './taskService'
export const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
export function dayKey(instant, timezone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(new Date(instant))
      .map((p) => [p.type, p.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}
export function queryTasks(
  tasks,
  { search = '', status = '', priority = '', category = '', sort = 'deadline' } = {},
  now = new Date(),
) {
  const needle = search.trim().toLowerCase()
  const selected = tasks.filter(
    (t) =>
      (!needle || `${t.title} ${t.description}`.toLowerCase().includes(needle)) &&
      (!status || (status === 'overdue' ? isOverdue(t, now) : t.status === status)) &&
      (!priority || t.priority === priority) &&
      (!category || (category === 'none' ? t.category_id === null : t.category_id === category)),
  )
  const compare = (a, b) => {
    if (sort === 'priority') return priorities.indexOf(b.priority) - priorities.indexOf(a.priority)
    if (sort === 'title') return a.title.localeCompare(b.title)
    if (sort === 'newest') return Date.parse(b.created_at) - Date.parse(a.created_at)
    const ad = a.due_at ? Date.parse(a.due_at) : Infinity,
      bd = b.due_at ? Date.parse(b.due_at) : Infinity
    return ad === bd ? 0 : ad < bd ? -1 : 1
  }
  return selected.sort((a, b) => compare(a, b) || a.id.localeCompare(b.id))
}
export function summarize(tasks, now, timezone) {
  const pending = tasks.filter((t) => t.status !== 'completed'),
    completed = tasks.length - pending.length
  const today = tasks.filter(
    (t) => t.due_at && dayKey(t.due_at, timezone) === dayKey(now, timezone),
  )
  return {
    pending: pending.length,
    completed,
    overdue: pending.filter((t) => isOverdue(t, now)).length,
    today,
    highToday: today.filter(
      (t) => t.status !== 'completed' && ['high', 'critical'].includes(t.priority),
    ).length,
    completion: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    total: tasks.length,
  }
}
export function taskBriefing(tasks, now, timezone) {
  const stats = summarize(tasks, now, timezone)
  if (!stats.total) return 'Your workspace is clear. Add a task whenever you’re ready.'
  const count = stats.today.filter((t) => t.status !== 'completed').length
  return `You have ${count} pending ${count === 1 ? 'task' : 'tasks'} due today, including ${stats.highToday} high or critical priority. ${stats.overdue ? `${stats.overdue} overdue ${stats.overdue === 1 ? 'task needs' : 'tasks need'} your attention.` : 'No tasks are overdue.'}`
}
export function deriveNotifications(tasks, now) {
  // BUSINESS RULE: Only local, currently actionable deadlines. Editing deadline
  // creates a new read key; completed/deleted tasks no longer produce notices.
  return queryTasks(
    tasks.filter(
      (t) =>
        t.status !== 'completed' && t.due_at && Date.parse(t.due_at) <= now.getTime() + 86400000,
    ),
    {},
    now,
  ).map((t) => {
    const kind = isOverdue(t, now) ? 'overdue' : 'upcoming'
    return {
      key: `${t.id}:${t.due_at}:${kind}`,
      task_id: t.id,
      title: t.title,
      kind,
      due_at: t.due_at,
    }
  })
}
export function monthCells(year, month) {
  // Use UTC only for abstract calendar arithmetic, never to derive local day membership.
  const first = new Date(Date.UTC(year, month, 1)),
    length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return [
    ...Array(first.getUTCDay()).fill(null),
    ...Array.from(
      { length },
      (_, i) => `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
    ),
  ]
}
