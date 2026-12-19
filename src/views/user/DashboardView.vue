<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { computed, onMounted, onUnmounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import ButlerGreeting from '../../components/dashboard/ButlerGreeting.vue'
import DailyOverview from '../../components/dashboard/DailyOverview.vue'
import DashboardTaskList from '../../components/dashboard/DashboardTaskList.vue'
import UpcomingResponsibilities from '../../components/dashboard/UpcomingResponsibilities.vue'
import WeekCalendarPreview from '../../components/calendar/WeekCalendarPreview.vue'
import { useWorkspaceStore } from '../../stores/workspaceStore'
import { useWorkspaceClock } from '../../composables/useWorkspaceClock'
import { useTaskStore } from '../../stores/taskStore'
import { useAssistantStore } from '../../stores/assistantStore'
import { useAuthStore } from '../../stores/authStore'
import { useConversationStore } from '../../stores/conversationStore'
import ButlerChatDrawer from '../../components/assistant/ButlerChatDrawer.vue'
import {
  browserTimezone,
  summarize,
  queryTasks,
  taskBriefing,
} from '../../services/productivityService'
const { displayName, assistantName, assistantPreset, avatar } = storeToRefs(useWorkspaceStore())
const store = useTaskStore(),
  assistant = useAssistantStore(),
  auth = useAuthStore(),
  chat = useConversationStore(),
  now = useWorkspaceClock(),
  timezone = browserTimezone()
const stats = computed(() =>
  store.error || store.loading ? null : summarize(store.tasks, now.value, timezone),
)
// GUARDRAIL: These are actual owned records. No mockup names/counts are fixtures in the UI.
const visibleTasks = computed(() => queryTasks(store.tasks, {}, now.value).slice(0, 5))
const upcoming = computed(() =>
  queryTasks(
    store.tasks.filter(
      (task) =>
        task.status !== 'completed' &&
        task.due_at &&
        Date.parse(task.due_at) >= now.value.getTime(),
    ),
  ).slice(0, 3),
)
onMounted(store.load)
let briefingTimer
watch(
  () =>
    JSON.stringify([
      store.loading,
      store.error,
      store.tasks,
      now.value.toLocaleDateString('en-CA', { timeZone: timezone }),
      auth.user,
    ]),
  () => {
    clearTimeout(briefingTimer)
    assistant.invalidate()
    if (!store.loading && !store.error)
      briefingTimer = setTimeout(() => assistant.load(timezone), 250)
  },
  { immediate: true, flush: 'sync' },
)
onUnmounted(() => {
  clearTimeout(briefingTimer)
  assistant.invalidate()
})
async function toggle(task) {
  await store.mutate(
    'save',
    { ...task, progress_percentage: task.status === 'completed' ? 0 : 100 },
    task.id,
  )
}
</script>
<template>
  <div class="mockup-dashboard">
    <p v-if="store.error" role="alert" class="form-error workspace-error">
      {{ store.error }} <ActionButton @click="store.load">Retry</ActionButton>
    </p>
    <p v-if="store.loading" role="status" class="sr-only">Loading your workspace…</p>
    <div class="dashboard-center">
      <ButlerGreeting
        interactive
        :suggested-action="assistant.briefing?.suggested_action"
        :name="displayName"
        :assistant-name="assistantName"
        :preset="assistantPreset"
        :avatar="avatar"
        :now="now"
        :timezone="timezone"
        :briefing="
          stats
            ? assistant.briefing?.briefing || taskBriefing(store.tasks, now, timezone)
            : 'Your briefing will appear once your task data loads.'
        "
        :briefing-loading="assistant.loading"
        :briefing-source="assistant.briefing?.source || 'deterministic'"
        @talk="chat.show"
      /><DashboardTaskList
        :tasks="visibleTasks"
        :categories="store.categories"
        :busy="store.loading"
        :now="now"
        :available="!!stats"
        @toggle="toggle"
      />
    </div>
    <aside class="dashboard-rail" aria-label="Overview, calendar and upcoming tasks">
      <DailyOverview :now="now" :timezone="timezone" :stats="stats" /><WeekCalendarPreview
        :tasks="stats ? store.tasks : []"
        :now="now"
        :timezone="timezone"
      /><UpcomingResponsibilities :tasks="upcoming" :available="!!stats" />
    </aside>
    <ButlerChatDrawer />
  </div>
</template>
