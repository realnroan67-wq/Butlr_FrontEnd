import { browserTimezone, dayKey } from './productivityService'
import { isOverdue } from './taskService'
export function deadlineLabel(task, now, timezone = browserTimezone()) {
  if (!task.due_at) return 'No deadline'
  const due = new Date(task.due_at),
    today = dayKey(now, timezone),
    key = dayKey(due, timezone),
    tomorrow = new Date(`${today}T12:00:00Z`)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const time = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(due)
  if (isOverdue(task, now))
    return `Overdue · ${new Intl.DateTimeFormat('en', { timeZone: timezone, month: 'short', day: 'numeric' }).format(due)}, ${time}`
  if (key === today) return `${task.status === 'completed' ? 'Today' : 'Due today'}, ${time}`
  if (key === tomorrow.toISOString().slice(0, 10)) return `Due tomorrow, ${time}`
  return `${task.status === 'completed' ? '' : 'Due '}${new Intl.DateTimeFormat('en', { timeZone: timezone, month: 'short', day: 'numeric' }).format(due)}`
}
