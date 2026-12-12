import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useAuthStore } from './authStore'

export const useWorkspaceStore = defineStore('workspace', () => {
  // ARCHITECTURE: Derive identity from auth state; do not duplicate persisted profile data.
  const auth = useAuthStore()
  const displayName = computed(() => auth.user?.name || 'there')
  const assistantName = computed(() => auth.user?.assistant_name || 'Butler')
  const avatar = computed(() => auth.user?.avatar_reference || null)
  return { displayName, assistantName, avatar }
})
