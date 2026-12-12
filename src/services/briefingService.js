// GUARDRAIL: Deterministic, no AI. Missing task data must never mean zero tasks.
export function greetingAt(now, timezone) {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(now),
  )
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}
export function foundationBriefing(name) {
  return `${name} is ready. Open My Tasks to review responsibilities and deadlines.`
}
