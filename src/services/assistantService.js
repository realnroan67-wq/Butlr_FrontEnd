import { assistantRepository } from '../repositories/assistantRepository'
export const assistantService = assistantRepository

// Suggestions are conversation starters, never commands or navigation supplied by a model.
export const intentPrompts = Object.freeze({
  plan_upcoming_tasks: 'Help me look ahead at upcoming responsibilities, one step at a time.',
  prioritize_tasks: 'Help me choose one manageable responsibility to focus on.',
  reorganize_schedule: 'Help me think through a gentler schedule. Do not change my tasks.',
  prepare_for_deadline: 'Help me prepare for a deadline with one small next step.',
  continue_task: 'Help me find a small next step for a task in progress.',
  review_accomplishments:
    'Help me reflect on what I have accomplished without pressure to do more.',
  plan_today: 'Help me make a manageable plan for today.',
  organize_workload: 'Help me break down my responsibilities into manageable steps.',
  getting_started: 'Help me get started with one small step.',
  general_assistance: 'I would like a little help deciding where to begin.',
})
