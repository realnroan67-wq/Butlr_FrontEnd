<script setup>
import { isOverdue } from '../../services/taskService'
import { deadlineLabel } from '../../services/dashboardService'
defineProps({
  tasks: { type: Array, required: true },
  categories: { type: Array, required: true },
  busy: { type: Boolean, default: false },
  now: { type: Date, required: true },
  available: { type: Boolean, default: true },
})
defineEmits(['toggle'])
</script>
<template>
  <section class="surface dashboard-task-panel" aria-labelledby="dashboard-tasks-title">
    <div class="panel-title-row">
      <h2 id="dashboard-tasks-title">
        <span class="section-icon"><v-icon icon="mdi-format-list-bulleted" /></span>Your Tasks
      </h2>
      <RouterLink to="/tasks">View All <v-icon icon="mdi-arrow-right" size="17" /></RouterLink>
    </div>
    <p class="sr-only">
      A snapshot of your tasks ordered by deadline. Manage all tasks using View All.
    </p>
    <p v-if="!available" class="panel-empty">
      Your tasks are unavailable. Please retry loading your workspace.
    </p>
    <div v-else-if="!tasks.length" class="panel-empty">
      <v-icon icon="mdi-checkbox-marked-circle-outline" size="35" />
      <h3>A fresh start, at your pace.</h3>
      <p>Add your first responsibility. Your butler will help you keep it in view.</p>
    </div>
    <ul v-else class="dashboard-task-rows">
      <li
        v-for="task in tasks"
        :key="task.id"
        :class="[
          'dashboard-task-row',
          `row-${task.status === 'completed' ? 'completed' : task.priority}`,
        ]"
      >
        <label class="task-check"
          ><input
            type="checkbox"
            :checked="task.status === 'completed'"
            :disabled="busy"
            :aria-label="`${task.status === 'completed' ? 'Reopen' : 'Complete'} ${task.title}`"
            @change="$emit('toggle', task)" /><span aria-hidden="true"
            ><v-icon v-if="task.status === 'completed'" icon="mdi-check" size="17" /></span></label
        ><RouterLink
          class="dashboard-task-name"
          :class="{ 'is-completed': task.status === 'completed' }"
          :to="{ path: '/tasks', query: { edit: task.id } }"
          >{{ task.title }}</RouterLink
        ><span class="category-pill">{{
          categories.find((c) => c.id === task.category_id)?.name || 'Uncategorized'
        }}</span
        ><span class="dashboard-deadline" :class="{ 'is-overdue': isOverdue(task, now) }"
          ><v-icon icon="mdi-calendar-blank-outline" size="17" /><span>{{
            deadlineLabel(task, now)
          }}</span></span
        ><span
          :class="[
            'task-status-pill',
            `status-${task.status === 'completed' ? 'completed' : task.priority}`,
          ]"
          >{{ task.status === 'completed' ? 'Completed' : task.priority }}</span
        >
      </li>
    </ul>
    <RouterLink class="dashboard-add-task" to="/tasks?new=1"
      ><v-icon icon="mdi-plus" size="24" />Add a new task</RouterLink
    >
  </section>
</template>
