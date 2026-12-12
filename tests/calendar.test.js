import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import MonthCalendar from '../src/components/calendar/MonthCalendar.vue'
import DailyOverview from '../src/components/dashboard/DailyOverview.vue'
const props = {
  year: 2026,
  month: 11,
  selected: '2026-12-10',
  tasks: [{ due_at: '2026-12-09T20:00:00Z' }],
  timezone: 'Asia/Manila',
  now: new Date('2026-12-10T08:00:00Z'),
}
describe('calendar interaction and data-driven overview', () => {
  it('announces task counts and emits the chosen timezone date', async () => {
    const wrapper = mount(MonthCalendar, { props })
    const date = wrapper.get('[aria-label="2026-12-10, 1 tasks"]')
    expect(date.attributes('aria-current')).toBe('date')
    expect(date.attributes('aria-pressed')).toBe('true')
    await date.trigger('click')
    expect(wrapper.emitted('select')[0]).toEqual(['2026-12-10'])
    await wrapper.get('[aria-label="Next month"]').trigger('click')
    expect(wrapper.emitted('next')).toHaveLength(1)
  })
  it('omits navigation buttons in the compact date-picker preview', () => {
    const wrapper = mount(MonthCalendar, { props: { ...props, compact: true } })
    expect(wrapper.find('[aria-label="Next month"]').exists()).toBe(false)
  })
  it('renders actual numeric zero metrics separately from unavailable data', () => {
    const wrapper = mount(DailyOverview, {
      props: {
        now: props.now,
        timezone: props.timezone,
        stats: { pending: 0, completed: 2, overdue: 0, total: 2, completion: 100 },
      },
    })
    expect(wrapper.findAll('dd').map((dd) => dd.text())).toEqual(['2', '0', '0'])
    expect(wrapper.get('progress').attributes('value')).toBe('100')
  })
})
