<script setup>
defineProps({ now: { type: Date, required: true }, timezone: { type: String, required: true } })
</script>
<template>
  <section class="surface" aria-labelledby="day-title">
    <div class="section-heading">
      <h2 id="day-title">Your day ahead</h2>
      <v-icon icon="mdi-calendar-blank-outline" />
    </div>
    <div class="date-tile">
      <strong>{{
        new Intl.DateTimeFormat('en', { timeZone: timezone, day: 'numeric' }).format(now)
      }}</strong><span>{{
        new Intl.DateTimeFormat('en', { timeZone: timezone, weekday: 'long' }).format(now)
      }}</span>
    </div>
    <p class="widget-note">View your scheduled responsibilities in the monthly calendar.</p>
    <RouterLink to="/calendar" class="text-link"
      >Open calendar <v-icon icon="mdi-arrow-right" size="17"
    /></RouterLink>
  </section>
</template>
