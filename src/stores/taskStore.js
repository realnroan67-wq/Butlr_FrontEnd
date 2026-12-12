import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { taskRepository } from '../repositories/taskRepository'
import { useAuthStore } from './authStore'

export const useTaskStore = defineStore('tasks', () => {
  const tasks = ref([]),
    categories = ref([]),
    loading = ref(false),
    error = ref(''),
    ownerId = ref(null),
    notificationReads = ref({})
  const auth = useAuthStore()
  let requestId = 0
  watch(
    () => auth.sessionRevision,
    () => {
      requestId++
      tasks.value = []
      categories.value = []
      notificationReads.value = {}
      ownerId.value = null
      error.value = ''
      loading.value = false
    },
    { flush: 'sync' },
  )
  const begin = () => ({ id: ++requestId, revision: auth.sessionRevision, owner: auth.user?.id })
  const current = (token) => token.id === requestId && token.revision === auth.sessionRevision
  function publish(data, token) {
    tasks.value = data.tasks
    categories.value = data.categories
    notificationReads.value = data.notification_reads || {}
    ownerId.value = token.owner
  }
  async function load() {
    const token = begin()
    loading.value = true
    error.value = ''
    tasks.value = []
    categories.value = []
    notificationReads.value = {}
    try {
      const data = await taskRepository.list()
      if (current(token)) publish(data, token)
    } catch (err) {
      if (current(token)) error.value = err.message
    } finally {
      if (current(token)) loading.value = false
    }
  }
  async function mutate(method, ...args) {
    if (loading.value) return false
    const token = begin()
    loading.value = true
    error.value = ''
    try {
      if (!token.owner || ownerId.value !== token.owner)
        throw new Error('Your account changed. Reload tasks before continuing.')
      await taskRepository[method](...args)
      // The server may have committed the write; never refresh or publish into a later session.
      if (!current(token)) return false
      const data = await taskRepository.list()
      if (!current(token)) return false
      publish(data, token)
      return true
    } catch (err) {
      if (current(token)) error.value = err.message
      return false
    } finally {
      if (current(token)) loading.value = false
    }
  }
  async function exportData() {
    const revision = auth.sessionRevision
    const result = await taskRepository.exportData()
    if (revision !== auth.sessionRevision)
      throw new Error('Your session changed. Export again from the current workspace.')
    return result
  }
  async function reset() {
    const revision = auth.sessionRevision
    await taskRepository.reset()
    if (revision !== auth.sessionRevision)
      throw new Error('Your session changed. Reload the current workspace.')
    await load()
  }
  return {
    tasks,
    categories,
    notificationReads,
    loading,
    error,
    ownerId,
    load,
    mutate,
    exportData,
    reset,
  }
})
