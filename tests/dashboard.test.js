import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { greetingAt, foundationBriefing } from '../src/services/briefingService'
import ButlerGreeting from '../src/components/dashboard/ButlerGreeting.vue'
import DailyOverview from '../src/components/dashboard/DailyOverview.vue'
import DayPreview from '../src/components/dashboard/DayPreview.vue'
const stubs = { RouterLink: { template: '<a><slot /></a>' }, VIcon: true }
describe('dashboard presentation', () => {
  it.each([
    ['00:00', 'Good morning'],
    ['11:59', 'Good morning'],
    ['12:00', 'Good afternoon'],
    ['17:59', 'Good afternoon'],
    ['18:00', 'Good evening'],
  ])('greets at UTC %s', (time, expected) => {
    expect(greetingAt(new Date(`2026-12-10T${time}:00Z`), 'UTC')).toBe(expected)
  })
  it('uses the selected timezone instead of UTC for greeting', () => {
    expect(greetingAt(new Date('2026-12-10T04:00:00Z'), 'Asia/Manila')).toBe('Good afternoon')
  })
  it('does not invent task statistics in the foundation briefing', () => {
    expect(foundationBriefing('Alfred')).toContain('Alfred is ready')
    expect(foundationBriefing('Alfred')).toContain('Open My Tasks')
  })
  it('renders personalized text safely with independent avatar', () => {
    const wrapper = mount(ButlerGreeting, {
      props: {
        name: '<b>Alex</b>',
        assistantName: 'Alfred',
        now: new Date('2026-12-10T08:00:00Z'),
        timezone: 'UTC',
      },
      global: { stubs },
    })
    expect(wrapper.get('h1').text()).toBe('Good morning, <b>Alex</b>.')
    expect(wrapper.find('b').exists()).toBe(false)
    expect(wrapper.get('img').attributes('alt')).toContain('Alfred')
  })
  it('marks unknown statistics as unavailable rather than zero', () => {
    const wrapper = mount(DailyOverview, { props: { now: new Date(), timezone: 'UTC' } })
    expect(wrapper.findAll('dd')).toHaveLength(3)
    expect(wrapper.findAll('dd').every((dd) => dd.text().includes('Not available yet'))).toBe(true)
  })
  it('keeps day preview consistent across midnight in the configured timezone', () => {
    const wrapper = mount(DayPreview, {
      props: { now: new Date('2026-12-09T20:00:00Z'), timezone: 'Asia/Manila' },
      global: { stubs },
    })
    expect(wrapper.get('.date-tile strong').text()).toBe('10')
    expect(wrapper.get('.date-tile span').text()).toBe('Thursday')
  })
})
