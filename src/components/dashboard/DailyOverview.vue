<script setup>
defineProps({
  now: { type: Date, required: true },
  timezone: { type: String, required: true },
  stats: { type: Object, default: null },
})
const circumference = 2 * Math.PI * 56
</script>
<template>
  <section class="surface overview-panel" aria-labelledby="overview-title">
    <h2 id="overview-title">Today’s Overview</h2>
    <p class="overview-date">
      {{
        new Intl.DateTimeFormat('en', {
          timeZone: timezone,
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(now)
      }}
    </p>
    <div class="overview-content">
      <div class="completion-ring" aria-hidden="true">
        <svg viewBox="0 0 140 140">
          <circle class="ring-track" cx="70" cy="70" r="56" />
          <circle
            class="ring-value"
            cx="70"
            cy="70"
            r="56"
            :stroke-dasharray="`${((stats?.completion || 0) / 100) * circumference} ${circumference}`"
          /></svg
        ><strong>{{ stats ? `${stats.completion}%` : '—' }}</strong>
      </div>
      <dl class="overview-metrics">
        <div v-for="label in ['Completed', 'Pending', 'Overdue']" :key="label">
          <dt><i :class="`metric-${label.toLowerCase()}`" aria-hidden="true" />{{ label }}</dt>
          <dd v-if="stats">{{ stats[label.toLowerCase()] }}</dd>
          <dd v-else>
            <span aria-hidden="true">—</span><span class="sr-only">Not available yet</span>
          </dd>
        </div>
      </dl>
    </div>
    <template v-if="stats"
      ><label for="completion-meter" class="sr-only"
        >{{ stats.completion }}% completed · {{ stats.completed }} of {{ stats.total }} tasks across
        your workspace</label
      ><progress id="completion-meter" class="sr-only" :value="stats.completion" max="100">
        {{ stats.completion }}%
      </progress></template
    >
    <p v-else class="widget-note">Statistics unavailable until your task data loads.</p>
  </section>
</template>
