<script setup>
import ActionButton from '../common/ActionButton.vue'

import { computed, ref } from 'vue'
import { dayKey } from '../../services/productivityService'
const props = defineProps({
  now: { type: Date, required: true },
  timezone: { type: String, required: true },
  tasks: { type: Array, required: true },
})
const offset = ref(0)
const today = computed(() => dayKey(props.now, props.timezone))
const anchor = computed(() => {
  const date = new Date(`${today.value}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + offset.value * 7)
  return date
})
const days = computed(() => {
  const start = new Date(anchor.value)
  start.setUTCDate(start.getUTCDate() - start.getUTCDay())
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setUTCDate(date.getUTCDate() + index)
    return { key: date.toISOString().slice(0, 10), number: date.getUTCDate() }
  })
})
const label = computed(() =>
  new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    anchor.value,
  ),
)
function deadlines(key) {
  return props.tasks.filter((task) => task.due_at && dayKey(task.due_at, props.timezone) === key)
}
</script>
<template>
  <section class="surface week-calendar" aria-labelledby="preview-calendar-title">
    <div class="panel-title-row">
      <h2 id="preview-calendar-title" aria-live="polite">{{ label }}</h2>
      <div class="calendar-arrows">
        <ActionButton aria-label="Previous week" @click="offset--">
          <v-icon icon="mdi-chevron-left" size="22" /></ActionButton
        ><ActionButton aria-label="Next week" @click="offset++">
          <v-icon icon="mdi-chevron-right" size="22" />
        </ActionButton>
      </div>
    </div>
    <div class="week-days">
      <span v-for="day in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']" :key="day">{{
        day
      }}</span><RouterLink
        v-for="day in days"
        :key="day.key"
        :to="{ path: '/calendar', query: { date: day.key } }"
        :aria-label="`${day.key}, ${deadlines(day.key).length} task deadlines`"
        :aria-current="day.key === today ? 'date' : undefined"
        :class="{ 'is-today': day.key === today }"
        >{{ day.number
        }}<i
          v-if="deadlines(day.key).length"
          class="deadline-dot"
          :class="{
            urgent: deadlines(day.key).some(
              (t) => t.status !== 'completed' && ['critical', 'high'].includes(t.priority),
            ),
          }"
          aria-hidden="true"
      /></RouterLink>
    </div>
  </section>
</template>
