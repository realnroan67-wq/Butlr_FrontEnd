import { defineStore } from 'pinia'
import { computed } from 'vue'
import { preferenceSnapshot } from '../services/personalizationService'
import { useAuthStore } from './authStore'

export const useWorkspaceStore = defineStore('workspace', () => {
  // ARCHITECTURE: Derive identity from auth state; do not duplicate persisted profile data.
  const auth = useAuthStore()
  const displayName = computed(() => auth.user?.name || 'there')
  const assistantName = computed(() => preferenceSnapshot(auth.user || {}).assistant_name)
  const assistantPreset = computed(() => preferenceSnapshot(auth.user || {}).assistant_preset)
  const avatar = computed(() => null)
  return { displayName, assistantName, assistantPreset, avatar }
})
