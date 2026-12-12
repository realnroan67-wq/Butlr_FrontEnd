export const priorities = ['low', 'medium', 'high', 'critical']
const validDate = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value))
export function normalizeTask(input, previous, userId, now = new Date(), id = crypto.randomUUID()) {
  const title = input.title?.trim()
  if (!title || title.length > 200) throw new Error('Title must contain 1–200 characters.')
  if (typeof input.description !== 'string' || input.description.length > 5000)
    throw new Error('Description must be at most 5000 characters.')
  if (!priorities.includes(input.priority)) throw new Error('Choose a valid priority.')
  const progress = Number(input.progress_percentage)
  if (
    input.progress_percentage === '' ||
    input.progress_percentage == null ||
    !Number.isInteger(progress) ||
    progress < 0 ||
    progress > 100
  )
    throw new Error('Progress must be an integer from 0 to 100.')
  const estimate =
    input.estimated_minutes === '' || input.estimated_minutes == null
      ? null
      : Number(input.estimated_minutes)
  if (estimate !== null && (!Number.isInteger(estimate) || estimate < 1 || estimate > 525600))
    throw new Error('Workload must be 1–525600 whole minutes, or blank.')
  if (input.due_at !== null && !validDate(input.due_at))
    throw new Error('Choose a valid deadline, or leave it blank.')
  // BUSINESS RULE: Progress is authoritative; completion and delivery are separate.
  const completed = progress === 100
  const timestamp = new Date(
    Math.max(now.getTime(), previous ? Date.parse(previous.updated_at) + 1 : now.getTime()),
  ).toISOString()
  return {
    id: previous?.id || id,
    user_id: userId,
    category_id: input.category_id || null,
    title,
    description: input.description,
    priority: input.priority,
    status: completed ? 'completed' : 'pending',
    due_at: input.due_at ? new Date(input.due_at).toISOString() : null,
    estimated_minutes: estimate,
    progress_percentage: progress,
    completed_at: completed ? previous?.completed_at || timestamp : null,
    created_at: previous?.created_at || timestamp,
    updated_at: timestamp,
  }
}
export function isOverdue(task, now = new Date()) {
  return (
    task.status !== 'completed' && task.due_at !== null && Date.parse(task.due_at) < now.getTime()
  )
}
export function toLocalInput(instant) {
  if (!instant) return ''
  const date = new Date(instant)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
export function fromLocalInput(value) {
  if (!value) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime()) || toLocalInput(date.toISOString()) !== value)
    throw new Error('This local time does not exist. Choose another deadline.')
  // BUSINESS RULE: Reject DST overlaps instead of silently choosing one instant.
  for (let minutes = -180; minutes <= 180; minutes += 15) {
    if (minutes && toLocalInput(new Date(date.getTime() + minutes * 60000).toISOString()) === value)
      throw new Error(
        'This local time is ambiguous due to a clock change. Choose another deadline.',
      )
  }
  return date.toISOString()
}
