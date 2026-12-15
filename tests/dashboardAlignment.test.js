import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import DashboardTaskList from '../src/components/dashboard/DashboardTaskList.vue'
import WeekCalendarPreview from '../src/components/calendar/WeekCalendarPreview.vue'
import ButlerAvatar from '../src/components/butler/ButlerAvatar.vue'
import { deadlineLabel } from '../src/services/dashboardService'

const now = new Date('2026-12-31T16:30:00Z')
const stubs = { RouterLink: RouterLinkStub, VIcon: true }
const task = {
  id: 'task-1',
  title: '<b>Review design</b>',
  priority: 'high',
  status: 'pending',
  due_at: '2027-01-01T09:00:00Z',
  category_id: null,
  progress_percentage: 0,
}

describe('dashboard alignment behavior', () => {
  it('renders safe task text and emits completion intent without changing the record', async () => {
    const wrapper = mount(DashboardTaskList, {
      props: { tasks: [task], categories: [], now },
      global: { stubs },
    })
    expect(wrapper.get('.dashboard-task-name').text()).toBe(task.title)
    expect(wrapper.find('b').exists()).toBe(false)
    expect(wrapper.get('.category-pill').text()).toBe('Uncategorized')
    await wrapper.get('input').setValue(true)
    expect(wrapper.emitted('toggle')[0]).toEqual([task])
    expect(task.progress_percentage).toBe(0)
    await wrapper.setProps({ busy: true })
    expect(wrapper.get('input').element.disabled).toBe(true)
  })
  it('presents completed tasks as reopenable and links to the existing editor', () => {
    const wrapper = mount(DashboardTaskList, {
      props: { tasks: [{ ...task, status: 'completed' }], categories: [], now },
      global: { stubs },
    })
    expect(wrapper.get('input').element.checked).toBe(true)
    expect(wrapper.get('input').attributes('aria-label')).toBe(`Reopen ${task.title}`)
    expect(wrapper.get('.task-status-pill').text()).toBe('Completed')
    expect(
      wrapper
        .findAllComponents(RouterLinkStub)
        .some((link) => link.props('to')?.query?.edit === task.id),
    ).toBe(true)
  })
  it('distinguishes failed task loading from an empty workspace', () => {
    const wrapper = mount(DashboardTaskList, {
      props: { tasks: [], categories: [], now, available: false },
      global: { stubs },
    })
    expect(wrapper.text()).toContain('unavailable')
    expect(wrapper.text()).not.toContain('A fresh start')
  })
  it('uses the illustration only for the hero and retains a trusted fallback on load failure', async () => {
    const wrapper = mount(ButlerAvatar, {
      props: { hero: true, src: 'https://invalid.example/avatar.png' },
    })
    expect(wrapper.get('img').attributes('src')).toBe('/images/butler-marketing.webp')
    await wrapper.get('img').trigger('error')
    expect(wrapper.get('img').attributes('src')).toBe('/images/butler-marketing.webp')
  })
  it('uses the local day across year rollover and navigates whole weeks', async () => {
    const wrapper = mount(WeekCalendarPreview, {
      props: { now, timezone: 'Asia/Manila', tasks: [task] },
      global: { stubs },
    })
    expect(wrapper.get('h2').text()).toBe('January 2027')
    const today = wrapper
      .findAllComponents(RouterLinkStub)
      .find((link) => link.attributes('aria-current') === 'date')
    expect(today.props('to').query.date).toBe('2027-01-01')
    expect(today.attributes('aria-label')).toBe('2027-01-01, 1 task deadlines')
    await wrapper.get('[aria-label="Previous week"]').trigger('click')
    expect(wrapper.get('h2').text()).toBe('December 2026')
    expect(
      wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to').query.date),
    ).toEqual([
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
    ])
  })
})

describe('dashboard deadline wording', () => {
  it('uses the configured local day rather than the UTC date', () => {
    expect(deadlineLabel(task, now, 'Asia/Manila')).toBe('Due today, 5:00 PM')
    expect(deadlineLabel(task, now, 'UTC')).toBe('Due tomorrow, 9:00 AM')
  })
  it('keeps completed records out of overdue wording', () => {
    const past = { ...task, due_at: '2026-12-31T15:30:00Z' }
    expect(deadlineLabel(past, now, 'Asia/Manila')).toContain('Overdue')
    expect(deadlineLabel({ ...past, status: 'completed' }, now, 'Asia/Manila')).not.toContain(
      'Overdue',
    )
  })
  it('handles tomorrow across a daylight-saving boundary using calendar days', () => {
    expect(
      deadlineLabel(
        { ...task, due_at: '2026-03-09T13:00:00Z' },
        new Date('2026-03-08T05:30:00Z'),
        'America/New_York',
      ),
    ).toBe('Due tomorrow, 9:00 AM')
    expect(deadlineLabel({ ...task, due_at: null }, now, 'UTC')).toBe('No deadline')
  })
})
