import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { assistantService, intentPrompts } from '../services/assistantService'
import { useAuthStore } from './authStore'

export const useConversationStore = defineStore('conversation', () => {
  const auth = useAuthStore(),
    open = ref(false),
    busy = ref(false),
    error = ref(''),
    conversations = ref([]),
    messages = ref([]),
    current = ref(null),
    draft = ref(''),
    usage = ref(null),
    page = ref(1),
    historyPage = ref(1),
    more = ref(false),
    moreHistory = ref(false),
    retry = ref(null),
    activity = ref(''),
    historyLoaded = ref(false)
  let operation = 0,
    newId = null
  watch(
    () => [auth.sessionRevision, auth.user?.ai_enabled, auth.user?.ai_context_enabled].join(':'),
    () => {
      operation++
      open.value = false
      busy.value = false
      error.value = ''
      conversations.value = []
      messages.value = []
      current.value = null
      draft.value = ''
      usage.value = null
      retry.value = null
      newId = null
      page.value = 1
      historyPage.value = 1
      more.value = false
      moreHistory.value = false
      activity.value = ''
      historyLoaded.value = false
    },
    { flush: 'sync' },
  )
  async function run(action, kind = 'loading') {
    if (busy.value) return false
    const token = ++operation,
      revision = auth.sessionRevision
    const valid = () => token === operation && revision === auth.sessionRevision
    busy.value = true
    activity.value = kind
    error.value = ''
    try {
      await action(valid)
      return valid()
    } catch (err) {
      if (valid())
        error.value =
          err.status === 503
            ? 'The assistant cannot connect right now. Your message is kept; you can retry later.'
            : err.message || 'Could not connect. Please try again.'
      return false
    } finally {
      if (valid()) {
        busy.value = false
        activity.value = ''
      }
    }
  }
  const ordered = (items) => [...items].sort((a, b) => a.id.localeCompare(b.id))
  function restoreRetry() {
    const last = messages.value.at(-1)
    retry.value =
      last?.role === 'user' && last.status !== 'completed'
        ? {
            request_id: last.request_id,
            content: last.content,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          }
        : null
  }
  async function show(intent) {
    open.value = true
    if (busy.value || !auth.user?.ai_enabled) return
    const prompt = Object.hasOwn(intentPrompts, intent) ? intentPrompts[intent] : null
    if (!historyLoaded.value) {
      const loaded = await run(async (valid) => {
        const [list, limits] = await Promise.all([
          assistantService.list(),
          assistantService.usage(),
        ])
        if (!valid()) return
        conversations.value = list.data
        historyPage.value = 1
        moreHistory.value = !!list.next_page_url
        usage.value = limits.data
        if (list.data.length) {
          const result = await assistantService.messages(list.data[0].id)
          if (!valid()) return
          current.value = list.data[0]
          messages.value = ordered(result.data)
          restoreRetry()
          more.value = !!result.next_page_url
        }
        historyLoaded.value = true
      })
      if (!loaded) return
    }
    // A clicked suggestion is an explicit, read-only conversation request; never replay a failed turn.
    if (prompt) {
      if (retry.value) {
        error.value =
          'Please retry the kept message or start a new conversation before choosing a new suggestion.'
        return
      }
      draft.value = prompt
      await send()
    }
  }
  function fresh() {
    if (busy.value) return
    current.value = null
    messages.value = []
    draft.value = ''
    retry.value = null
    newId = null
    page.value = 1
    more.value = false
    error.value = ''
  }
  async function select(item) {
    if (busy.value || item.id === current.value?.id) return
    await run(async (valid) => {
      const result = await assistantService.messages(item.id)
      if (!valid()) return
      current.value = item
      messages.value = ordered(result.data)
      page.value = 1
      more.value = !!result.next_page_url
      draft.value = ''
      restoreRetry()
    })
  }
  async function older(history = false) {
    await run(async (valid) => {
      const result = history
        ? await assistantService.list(historyPage.value + 1)
        : await assistantService.messages(current.value.id, page.value + 1)
      if (!valid()) return
      if (history) {
        const known = new Set(conversations.value.map((item) => item.id))
        conversations.value.push(...result.data.filter((item) => !known.has(item.id)))
        historyPage.value++
        moreHistory.value = !!result.next_page_url
      } else {
        const known = new Set(messages.value.map((item) => item.id))
        messages.value = ordered([
          ...messages.value,
          ...result.data.filter((item) => !known.has(item.id)),
        ])
        page.value++
        more.value = !!result.next_page_url
      }
    })
  }
  async function send(retrying = false) {
    if (usage.value?.available === false) {
      error.value =
        'AI assistance is currently unavailable. Your saved conversations and tasks are still accessible.'
      return
    }
    if (busy.value || !auth.user?.ai_enabled || (!retrying && (retry.value || !draft.value.trim())))
      return
    const input = retrying
      ? retry.value
      : {
          request_id: crypto.randomUUID(),
          content: draft.value.trim(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        }
    if (!input) return
    await run(async (valid) => {
      retry.value = input
      if (!current.value) {
        newId ||= crypto.randomUUID()
        const result = await assistantService.create({
          request_id: newId,
          context_type: 'dashboard',
        })
        if (!valid()) return
        current.value = result.data
        conversations.value.unshift(result.data)
        newId = null
      }
      if (!messages.value.some((m) => m.request_id === input.request_id && m.role === 'user'))
        messages.value.push({
          id: input.request_id,
          request_id: input.request_id,
          role: 'user',
          content: input.content,
          status: 'pending',
        })
      draft.value = ''
      let result
      try {
        result = await assistantService.send(current.value.id, input)
      } catch (err) {
        if (valid()) {
          const kept = messages.value.find(
            (m) => m.request_id === input.request_id && m.role === 'user',
          )
          if (kept) kept.status = 'failed'
        }
        throw err
      }
      if (!valid()) return
      messages.value = ordered(result.data)
      page.value = 1
      more.value = !!result.next_page_url
      retry.value = null
      if (result.meta?.usage) usage.value = result.meta.usage
    }, 'sending')
  }
  async function rename(title) {
    if (!current.value || !title.trim()) return
    await run(async (valid) => {
      const result = await assistantService.rename(current.value.id, title.trim())
      if (valid()) {
        Object.assign(current.value, result.data)
        conversations.value = conversations.value.map((c) =>
          c.id === result.data.id ? result.data : c,
        )
      }
    }, 'renaming')
  }
  async function checkAvailability() {
    await run(async (valid) => {
      const result = await assistantService.usage()
      if (valid()) usage.value = result.data
    })
  }
  async function remove(all = false) {
    return await run(async (valid) => {
      if (all) await assistantService.clear()
      else await assistantService.remove(current.value.id)
      if (!valid()) return
      conversations.value = all ? [] : conversations.value.filter((c) => c.id !== current.value.id)
      current.value = null
      messages.value = []
      retry.value = null
      draft.value = ''
      newId = null
      page.value = 1
      more.value = false
      historyLoaded.value = false
      historyPage.value = 1
      moreHistory.value = false
    }, 'deleting')
  }
  return {
    open,
    busy,
    error,
    conversations,
    messages,
    current,
    draft,
    usage,
    more,
    moreHistory,
    retry,
    activity,
    historyLoaded,
    show,
    fresh,
    select,
    older,
    send,
    rename,
    remove,
    checkAvailability,
  }
})
