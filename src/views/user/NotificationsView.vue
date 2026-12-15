<script setup>
import ActionButton from '../../components/common/ActionButton.vue'

import { computed, onMounted } from 'vue'
import { useTaskStore } from '../../stores/taskStore'
import { useWorkspaceClock } from '../../composables/useWorkspaceClock'
import { deriveNotifications } from '../../services/productivityService'
const store = useTaskStore(),
  now = useWorkspaceClock()
const notices = computed(() => deriveNotifications(store.tasks, now.value))
onMounted(store.load)
</script>
<template>
  <div class="page-heading">
    <div>
      <p class="eyebrow">ONLY WHAT NEEDS YOUR ATTENTION</p>
      <h1>Notifications</h1>
    </div>
  </div>
  <p class="widget-note">
    Overdue tasks and deadlines within the next 24 hours. Evaluated while this app is open; no email
    or closed-browser delivery.
  </p>
  <p v-if="store.error" role="alert" class="form-error">
    {{ store.error }} <ActionButton @click="store.load">Retry</ActionButton>
  </p>
  <p v-if="store.loading" role="status">Working…</p>
  <ul v-else class="task-list">
    <li v-for="notice in notices" :key="notice.key" class="surface">
      <p class="eyebrow">
        {{ store.notificationReads[notice.key] ? 'READ' : 'UNREAD' }} · {{ notice.kind }}
      </p>
      <h2>{{ notice.title }}</h2>
      <p class="widget-note">Due {{ new Date(notice.due_at).toLocaleString() }}</p>
      <RouterLink class="text-link" :to="{ path: '/tasks', query: { edit: notice.task_id } }"
        >Open task</RouterLink
      >
      <div class="task-actions">
        <ActionButton
          :disabled="store.loading"
          @click="
            store.mutate('markNotification', notice.key, !store.notificationReads[notice.key])
          "
        >
          {{ store.notificationReads[notice.key] ? 'Mark unread' : 'Mark read' }}
        </ActionButton>
      </div>
    </li>
  </ul>
  <p v-if="!store.loading && !store.error && !notices.length" class="surface">
    Nothing needs your attention right now.
  </p>
</template>
