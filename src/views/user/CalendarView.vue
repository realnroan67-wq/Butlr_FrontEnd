<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useTaskStore } from '../../stores/taskStore'
import { useWorkspaceClock } from '../../composables/useWorkspaceClock'
import { browserTimezone, dayKey, queryTasks } from '../../services/productivityService'
import MonthCalendar from '../../components/calendar/MonthCalendar.vue'
import TaskSummaryList from '../../components/tasks/TaskSummaryList.vue'
const store = useTaskStore(),
  now = useWorkspaceClock(),
  timezone = browserTimezone(),
  selected = ref(dayKey(now.value, timezone))
const year = ref(Number(selected.value.slice(0, 4))),
  month = ref(Number(selected.value.slice(5, 7)) - 1)
const requestedDate = useRoute().query.date
if (
  typeof requestedDate === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) &&
  Number(requestedDate.slice(0, 4)) >= 1900 &&
  Number.isFinite(Date.parse(`${requestedDate}T12:00:00Z`)) &&
  dayKey(`${requestedDate}T12:00:00Z`, 'UTC') === requestedDate
) {
  selected.value = requestedDate
  year.value = Number(requestedDate.slice(0, 4))
  month.value = Number(requestedDate.slice(5, 7)) - 1
}
const tasks = computed(() =>
  queryTasks(store.tasks.filter((t) => t.due_at && dayKey(t.due_at, timezone) === selected.value)),
)
onMounted(store.load)
function move(delta) {
  const date = new Date(Date.UTC(year.value, month.value + delta, 1))
  year.value = date.getUTCFullYear()
  month.value = date.getUTCMonth()
  selected.value = `${year.value}-${String(month.value + 1).padStart(2, '0')}-01`
}
function today() {
  selected.value = dayKey(now.value, timezone)
  year.value = Number(selected.value.slice(0, 4))
  month.value = Number(selected.value.slice(5, 7)) - 1
}
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">ROOM FOR WHAT’S AHEAD</p>
      <h1>Calendar</h1>
    </div>
    <RouterLink class="primary-button" to="/tasks?new=1">New task</RouterLink>
  </div>
  <p class="widget-note">
    Deadlines in {{ timezone }} · All scheduled tasks, including completed tasks.
  </p>
  <p v-if="store.error" role="alert" class="form-error">
    {{ store.error }} <ActionButton @click="store.load">Retry</ActionButton>
  </p>
  <p v-else-if="store.loading" role="status">Loading calendar…</p>
  <template v-else
    ><MonthCalendar
      :year="year"
      :month="month"
      :selected="selected"
      :tasks="store.tasks"
      :timezone="timezone"
      :now="now"
      @select="selected = $event"
      @previous="move(-1)"
      @next="move(1)"
      @today="today" />
    <section class="surface calendar-selection">
      <h2>Tasks for {{ selected }}</h2>
      <TaskSummaryList :tasks="tasks" empty-text="No deadlines on this date." /></section
  ></template>
</template>
