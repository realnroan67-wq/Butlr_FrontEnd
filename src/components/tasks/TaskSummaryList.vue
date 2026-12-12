<script setup>
defineProps({
  tasks: { type: Array, required: true },
  emptyText: { type: String, default: 'No tasks for this view.' },
})
</script>
<template>
  <ul v-if="tasks.length" class="summary-tasks">
    <li v-for="task in tasks" :key="task.id">
      <RouterLink :to="{ path: '/tasks', query: { edit: task.id } }"
        ><strong>{{ task.title }}</strong
        ><small
          >{{ task.status }} · {{ task.priority
          }}<template v-if="task.due_at">
            · {{ new Date(task.due_at).toLocaleString() }}</template
          ></small
        ></RouterLink
      >
    </li>
  </ul>
  <p v-else class="widget-note">{{ emptyText }}</p>
</template>
