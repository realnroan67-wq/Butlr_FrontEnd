<script setup>
import ActionButton from '../common/ActionButton.vue'

import { computed } from 'vue'
import { monthCells, dayKey } from '../../services/productivityService'
const props = defineProps({
  compact: { type: Boolean, default: false },
  year: { type: Number, required: true },
  month: { type: Number, required: true },
  selected: { type: String, required: true },
  tasks: { type: Array, required: true },
  timezone: { type: String, required: true },
  now: { type: Date, required: true },
})
defineEmits(['select', 'previous', 'next', 'today'])
const cells = computed(() => monthCells(props.year, props.month))
const monthLabel = computed(() =>
  new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(props.year, props.month, 1)),
  ),
)
const counts = computed(() => {
  const result = {}
  for (const task of props.tasks)
    if (task.due_at) {
      const key = dayKey(task.due_at, props.timezone)
      result[key] = (result[key] || 0) + 1
    }
  return result
})
</script>
<template>
  <section class="surface month-calendar">
    <div class="calendar-toolbar">
      <ActionButton v-if="!compact" aria-label="Previous month" @click="$emit('previous')"
        >‹</ActionButton
      >
      <h2 aria-live="polite">{{ monthLabel }}</h2>
      <ActionButton v-if="!compact" aria-label="Next month" @click="$emit('next')">›</ActionButton
      ><ActionButton v-if="!compact" @click="$emit('today')">Today</ActionButton>
    </div>
    <div class="calendar-grid">
      <span
        v-for="day in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']"
        :key="day"
        class="weekday"
        >{{ day }}</span><template v-for="(key, index) in cells" :key="key || `blank-${index}`"
        ><ActionButton
          v-if="key"
          :class="{ selected: key === selected, today: key === dayKey(now, timezone) }"
          :aria-pressed="key === selected"
          :aria-current="key === dayKey(now, timezone) ? 'date' : undefined"
          :aria-label="`${key}, ${counts[key] || 0} tasks`"
          @click="$emit('select', key)"
        >
          <span>{{ Number(key.slice(-2)) }}</span><small v-if="counts[key]"
            >{{ counts[key] }}<span class="calendar-task-word"> tasks</span></small
          ></ActionButton
        ><span v-else
      /></template>
    </div>
  </section>
</template>
