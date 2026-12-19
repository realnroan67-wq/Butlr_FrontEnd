import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { assistantService } from '../services/assistantService'
import { useAuthStore } from './authStore'
import { httpMode } from '../constants/persistence'

export const useAssistantStore = defineStore('assistant', () => {
  const auth = useAuthStore(),
    briefing = ref(null),
    loading = ref(false)
  let operation = 0
  function invalidate() {
    operation++
    briefing.value = null
    loading.value = false
  }
  watch(
    () =>
      JSON.stringify([
        auth.sessionRevision,
        auth.user?.ai_enabled,
        auth.user?.ai_briefings_enabled,
        auth.user?.ai_context_enabled,
        auth.user?.assistant_personality,
        auth.user?.assistant_name,
        auth.user?.communication_style,
        auth.user?.assistant_preset,
        auth.user?.preferred_form_of_address,
      ]),
    invalidate,
    { flush: 'sync' },
  )
  async function load(timezone) {
    const token = ++operation,
      revision = auth.sessionRevision
    briefing.value = null
    if (!httpMode || !auth.user?.ai_enabled || !auth.user?.ai_briefings_enabled) return
    loading.value = true
    try {
      // GET never generates. Only the explicit generation endpoint can consume provider quota.
      let result = await assistantService.briefing(timezone)
      if (token !== operation || revision !== auth.sessionRevision) return
      if (result.data.source === 'deterministic' && auth.user.ai_context_enabled)
        result = await assistantService.briefing(timezone, true)
      if (token === operation && revision === auth.sessionRevision) briefing.value = result.data
    } catch {
      /* Deterministic task briefing stays visible; AI must never block the workspace. */
    } finally {
      if (token === operation) loading.value = false
    }
  }
  return { briefing, loading, load, invalidate }
})
