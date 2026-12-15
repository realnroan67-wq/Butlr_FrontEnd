<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import ButlerGreeting from '../dashboard/ButlerGreeting.vue'
import DashboardTaskList from '../dashboard/DashboardTaskList.vue'
import DailyOverview from '../dashboard/DailyOverview.vue'
import WeekCalendarPreview from '../calendar/WeekCalendarPreview.vue'
import { summarize } from '../../services/productivityService'
// GUARDRAIL: Only these fictional props enter this preview. No stores, sessions or APIs.
const now = new Date('2026-12-15T01:00:00Z')
const categories = [
  { id: 'work', name: 'Work' },
  { id: 'personal', name: 'Personal' },
  { id: 'study', name: 'Study' },
]
const tasks = [
  {
    id: 'sample-1',
    title: 'Prepare the project presentation',
    category_id: 'work',
    priority: 'high',
    status: 'pending',
    progress_percentage: 25,
    due_at: '2026-12-15T09:00:00Z',
  },
  {
    id: 'sample-2',
    title: 'Read a chapter, take a little time',
    category_id: 'study',
    priority: 'medium',
    status: 'pending',
    progress_percentage: 0,
    due_at: '2026-12-16T08:00:00Z',
  },
  {
    id: 'sample-3',
    title: 'Send the weekly project update',
    category_id: 'work',
    priority: 'medium',
    status: 'completed',
    progress_percentage: 100,
    due_at: '2026-12-15T00:00:00Z',
  },
  {
    id: 'sample-4',
    title: 'Make time for a morning walk',
    category_id: 'personal',
    priority: 'low',
    status: 'completed',
    progress_percentage: 100,
    due_at: '2026-12-14T23:00:00Z',
  },
]
const stats = summarize(tasks, now, 'Asia/Manila')
const frame = ref(null),
  scale = ref(0.88)
let observer
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    scale.value = entry.contentRect.width / 1280
  })
  observer.observe(frame.value)
})
onUnmounted(() => observer?.disconnect())
</script>
<template>
  <figure class="marketing-preview" aria-label="BUTLR dashboard with a fictional sample workspace">
    <div class="preview-window-bar">
      <span aria-hidden="true">● ● ●</span><span>YOUR PERSONAL WORKSPACE</span
      ><span class="preview-sample">Sample data</span>
    </div>
    <div ref="frame" class="preview-viewport">
      <div
        class="preview-canvas"
        :style="{ transform: `scale(${scale})` }"
        inert
        aria-hidden="true"
      >
        <aside class="preview-sidebar">
          <img :src="'/images/butlr-mark.svg'" width="36" height="30" alt="" /><strong>BUTLR</strong
          ><span class="selected">⌂ &nbsp; Dashboard</span><span>☑ &nbsp; My Tasks</span
          ><span>▦ &nbsp; Calendar</span><span>▧ &nbsp; Categories</span
          ><small>Alex · Sample workspace</small>
        </aside>
        <div class="preview-workspace">
          <div class="mockup-dashboard">
            <div class="dashboard-center">
              <ButlerGreeting
                preview
                name="Alex"
                assistant-name="Butler"
                :now="now"
                timezone="Asia/Manila"
                briefing="You have 2 tasks to focus on. Start with your high-priority presentation, then make a little room for yourself."
              /><DashboardTaskList :tasks="tasks" :categories="categories" :now="now" busy />
            </div>
            <aside class="dashboard-rail">
              <DailyOverview :now="now" timezone="Asia/Manila" :stats="stats" /><WeekCalendarPreview
                :tasks="tasks"
                :now="now"
                timezone="Asia/Manila"
              />
            </aside>
          </div>
        </div>
      </div>
    </div>
    <figcaption>
      Actual BUTLR dashboard components. Fictional demonstration data; no private workspace is
      shown.
    </figcaption>
  </figure>
</template>
