import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { authService } from '../services/authService'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null),
    loading = ref(false),
    error = ref('')
  const revision = ref(0)
  let latestOperation = 0
  // Invalidate in-flight work even when the same account signs in again.
  watch(
    () => [user.value?.id, user.value?.role, user.value?.account_status].join(':'),
    () => {
      revision.value++
    },
    { flush: 'sync' },
  )
  const sessionRevision = computed(() => revision.value)
  async function run(method, input) {
    if (['login', 'register', 'logout', 'resetPassword'].includes(method)) revision.value++
    const requestedRevision = revision.value,
      operation = ++latestOperation
    loading.value = true
    error.value = ''
    try {
      const result = await authService[method](input)
      if (requestedRevision !== revision.value) return null
      if (
        ['login', 'register', 'updateProfile', 'updateAccountProfile', 'currentUser'].includes(
          method,
        )
      )
        user.value = result
      if (method === 'logout' || method === 'resetPassword') user.value = null
      return result
    } catch (err) {
      if (requestedRevision === revision.value) {
        if (method === 'currentUser') user.value = null
        error.value = err.message || 'Operation failed. Please retry.'
      }
      throw err
    } finally {
      if (operation === latestOperation) loading.value = false
    }
  }
  return { user, loading, error, sessionRevision, run }
})
