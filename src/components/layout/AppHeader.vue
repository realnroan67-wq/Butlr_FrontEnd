<script setup>
import ActionButton from '../common/ActionButton.vue'

// ARCHITECTURE: Header search delegates to the existing task query route.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTaskStore } from '../../stores/taskStore'
import { useAuthStore } from '../../stores/authStore'
import { useWorkspaceClock } from '../../composables/useWorkspaceClock'
import { deriveNotifications } from '../../services/productivityService'
defineProps({
  title: { type: String, default: 'Workspace' },
  menuOpen: { type: Boolean, default: false },
})
defineEmits(['toggle-menu'])
const route = useRoute(),
  router = useRouter(),
  store = useTaskStore(),
  auth = useAuthStore(),
  now = useWorkspaceClock(),
  search = ref(typeof route.query.search === 'string' ? route.query.search : ''),
  input = ref(null)
const unread = computed(() =>
  store.ownerId === auth.user?.id
    ? deriveNotifications(store.tasks, now.value).filter((n) => !store.notificationReads[n.key])
        .length
    : 0,
)
function submit() {
  router.push({ path: '/tasks', query: search.value.trim() ? { search: search.value.trim() } : {} })
}
function shortcut(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    input.value?.focus()
  }
}
watch(
  () => route.query.search,
  (value) => {
    if (route.path === '/tasks') search.value = typeof value === 'string' ? value : ''
  },
)
onMounted(() => window.addEventListener('keydown', shortcut))
onUnmounted(() => window.removeEventListener('keydown', shortcut))
</script>
<template>
  <header class="app-header workspace-header">
    <ActionButton
      id="navigation-toggle"
      class="menu-toggle icon-button"
      aria-label="Toggle navigation"
      aria-controls="workspace-sidebar"
      :aria-expanded="menuOpen"
      @click="$emit('toggle-menu')"
    >
      <v-icon icon="mdi-menu" /></ActionButton
    ><span class="sr-only">{{ title }}</span>
    <form class="workspace-search" role="search" @submit.prevent="submit">
      <ActionButton type="submit" aria-label="Search tasks">
        <v-icon icon="mdi-magnify" size="23" /></ActionButton
      ><label for="workspace-search" class="sr-only">Search tasks</label
      ><input
        id="workspace-search"
        ref="input"
        v-model="search"
        type="search"
        placeholder="Search your tasks…"
        maxlength="200"
      /><kbd aria-hidden="true">Ctrl K</kbd>
    </form>
    <RouterLink
      class="notification-button icon-button"
      to="/notifications"
      :aria-label="unread ? `Notifications, ${unread} unread` : 'Notifications'"
      ><v-icon icon="mdi-bell-outline" size="25" /><span
        v-if="unread"
        class="notification-dot"
        aria-hidden="true"
    /></RouterLink>
  </header>
</template>
