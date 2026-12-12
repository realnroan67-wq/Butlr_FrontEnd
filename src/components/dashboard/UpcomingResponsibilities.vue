<script setup>
defineProps({ tasks: { type: Array, required: true }, available: { type: Boolean, default: true } })
</script>
<template>
  <section class="surface upcoming-panel" aria-labelledby="upcoming-title">
    <div class="panel-title-row">
      <h2 id="upcoming-title">
        <span class="section-icon"><v-icon icon="mdi-clock-outline" /></span>Upcoming
      </h2>
      <RouterLink to="/tasks">View All <v-icon icon="mdi-arrow-right" size="16" /></RouterLink>
    </div>
    <p v-if="!available" class="panel-empty">Upcoming tasks unavailable.</p>
    <p v-else-if="!tasks.length" class="panel-empty">
      No upcoming deadlines. A little room to breathe.
    </p>
    <ul v-else class="upcoming-rows">
      <li v-for="task in tasks" :key="task.id">
        <span class="upcoming-icon"><v-icon icon="mdi-calendar-check-outline" size="24" /></span
        ><RouterLink :to="{ path: '/tasks', query: { edit: task.id } }"
          ><strong>{{ task.title }}</strong
          ><span>{{
            new Intl.DateTimeFormat('en', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            }).format(new Date(task.due_at))
          }}</span></RouterLink
        >
      </li>
    </ul>
  </section>
</template>
