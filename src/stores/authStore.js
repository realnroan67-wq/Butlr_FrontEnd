import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { authService } from '../services/authService'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null),
    loading = ref(false),
    error = ref('')
  const revision = ref(0)
  let latestOperation = 0
  let checkedAt = null,
    sessionCheck = null,
    failedCheck = null
  // Invalidate in-flight work even when the same account signs in again.
  watch(
    () => [user.value?.id, user.value?.role, user.value?.account_status].join(':'),
    () => {
      revision.value++
      checkedAt = null
      failedCheck = null
    },
    { flush: 'sync' },
  )
  const sessionRevision = computed(() => revision.value)
  async function run(method, input) {
    if (['login', 'register', 'logout', 'resetPassword'].includes(method)) {
      revision.value++
      checkedAt = null
      failedCheck = null
    }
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
      if (
        [
          'currentUser',
          'login',
          'register',
          'updateProfile',
          'updateAccountProfile',
          'logout',
          'resetPassword',
        ].includes(method)
      )
        checkedAt = Date.now()
      failedCheck = null
      return result
    } catch (err) {
      if (requestedRevision === revision.value) {
        if (method === 'currentUser') user.value = null
        error.value = err.message || 'Operation failed. Please retry.'
        if (method === 'currentUser') failedCheck = { at: Date.now(), error: err }
      }
      throw err
    } finally {
      if (operation === latestOperation) loading.value = false
    }
  }
  // This short in-memory navigation cache never replaces server authorization.
  // Session changes invalidate it; focus/expiry checks still call run directly.
  async function ensureSession() {
    if (checkedAt !== null && Date.now() - checkedAt < 15000) return user.value
    if (failedCheck && Date.now() - failedCheck.at < 15000) throw failedCheck.error
    if (sessionCheck?.revision === revision.value) return sessionCheck.promise
    const check = { revision: revision.value, promise: run('currentUser') }
    sessionCheck = check
    try {
      return await check.promise
    } finally {
      if (sessionCheck === check) sessionCheck = null
    }
  }
  return { user, loading, error, sessionRevision, run, ensureSession }
})
