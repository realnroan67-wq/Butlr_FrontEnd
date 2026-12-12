import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { adminRepository } from '../repositories/adminRepository'
import { useAuthStore } from './authStore'
export const useAdminStore = defineStore('admin', () => {
  const users = ref([]),
    events = ref([]),
    loading = ref(false),
    error = ref('')
  const auth = useAuthStore()
  let requestId = 0
  watch(
    () => auth.sessionRevision,
    () => {
      requestId++
      users.value = []
      events.value = []
      error.value = ''
      loading.value = false
    },
    { flush: 'sync' },
  )
  async function run(input) {
    if (loading.value) return false
    const revision = auth.sessionRevision,
      operation = ++requestId
    const current = () => operation === requestId && revision === auth.sessionRevision
    loading.value = true
    error.value = ''
    try {
      if (auth.user?.role !== 'admin') throw new Error('Administrator access required.')
      if (input) await adminRepository.setStatus(input)
      if (!current()) return false
      const result = await adminRepository.snapshot()
      if (!current()) return false
      users.value = result.users
      events.value = result.events
      return true
    } catch (err) {
      if (current()) error.value = err.message
      return false
    } finally {
      if (current()) loading.value = false
    }
  }
  return { users, events, loading, error, run }
})
