import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createAssistantRepository } from '../src/repositories/assistantRepository'
import { preferenceSnapshot, validatePreferencePatch } from '../src/services/personalizationService'
import { useAssistantStore } from '../src/stores/assistantStore'
import { useAuthStore } from '../src/stores/authStore'
import { useConversationStore } from '../src/stores/conversationStore'
import { mount, flushPromises } from '@vue/test-utils'
import ChatMessage from '../src/components/assistant/ChatMessage.vue'
import ButlerChatDrawer from '../src/components/assistant/ButlerChatDrawer.vue'
import { assistantBlocks } from '../src/utils/assistantMarkdown'
const api = vi.hoisted(() => ({
  briefing: vi.fn(),
  list: vi.fn(),
  usage: vi.fn(),
  messages: vi.fn(),
  create: vi.fn(),
  send: vi.fn(),
  remove: vi.fn(),
  clear: vi.fn(),
  rename: vi.fn(),
}))
vi.mock('../src/services/assistantService', () => ({
  assistantService: api,
  intentPrompts: { plan_today: 'Help me plan today.' },
}))
vi.mock('../src/constants/persistence', () => ({ httpMode: true }))

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
})
describe('optional AI briefings', () => {
  it('defaults all sharing off and rejects string consent values', () => {
    const prefs = preferenceSnapshot({ ai_enabled: 'true' })
    expect([prefs.ai_enabled, prefs.ai_context_enabled, prefs.ai_briefings_enabled]).toEqual([
      false,
      false,
      false,
    ])
    expect(() => validatePreferencePatch({ ai_enabled: 'true' })).toThrow()
    expect(validatePreferencePatch({ assistant_name: 'Luna' })).not.toHaveProperty('ai_enabled')
  })
  it('keeps cache reads separate from explicit generation', async () => {
    const client = { request: vi.fn(async () => ({ data: {} })) },
      repo = createAssistantRepository(client)
    await repo.briefing('Asia/Manila')
    expect(client.request).toHaveBeenLastCalledWith(
      '/api/assistant/briefing?timezone=Asia%2FManila',
      undefined,
    )
    await repo.briefing('Asia/Manila', true)
    expect(client.request).toHaveBeenLastCalledWith('/api/assistant/briefing/refresh', {
      method: 'POST',
      body: { timezone: 'Asia/Manila' },
    })
  })
  it('does not request AI when disabled', async () => {
    useAuthStore().user = { id: 'a', ai_enabled: false }
    await useAssistantStore().load('UTC')
    expect(api.briefing).not.toHaveBeenCalled()
  })
  it('discards late account responses before any generation', async () => {
    let resolve
    api.briefing.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r
        }),
    )
    const auth = useAuthStore(),
      store = useAssistantStore()
    auth.user = { id: 'a', ai_enabled: true, ai_briefings_enabled: true, ai_context_enabled: true }
    const loading = store.load('UTC')
    auth.user = { id: 'b', ai_enabled: false }
    resolve({ data: { source: 'deterministic', briefing: 'Private A' } })
    await loading
    expect(store.briefing).toBeNull()
    expect(api.briefing).toHaveBeenCalledTimes(1)
    expect(store.loading).toBe(false)
  })
  it('keeps deterministic UI on provider errors', async () => {
    useAuthStore().user = { id: 'a', ai_enabled: true, ai_briefings_enabled: true }
    api.briefing.mockRejectedValueOnce(new Error('Unavailable'))
    const store = useAssistantStore()
    await store.load('UTC')
    expect(store.briefing).toBeNull()
    expect(store.loading).toBe(false)
  })
})

describe('private chat state and rendering', () => {
  it('restores a failed message after reload and exposes a working retry without a new error', async () => {
    useAuthStore().user = { id: 'a', ai_enabled: true }
    const failed = {
      id: '1',
      request_id: 'kept-request',
      role: 'user',
      content: 'A fictional example',
      status: 'failed',
    }
    api.list.mockResolvedValue({ data: [{ id: 'owned', title: 'Fictional conversation' }] })
    api.usage.mockResolvedValue({ data: { daily_messages: 20, attempts: {} } })
    api.messages.mockResolvedValue({ data: [failed] })
    const chat = useConversationStore()
    await chat.show()
    const wrapper = mount(ButlerChatDrawer, {
      global: {
        stubs: { RouterLink: true, ModalDialog: { template: '<section><slot /></section>' } },
      },
    })
    expect(chat.error).toBe('')
    const retryButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('Retry kept message'))
    expect(retryButton).toBeDefined()
    chat.draft = 'Do not submit this as a new turn'
    await chat.send()
    expect(api.send).not.toHaveBeenCalled()
    api.send.mockResolvedValueOnce({
      data: [
        { ...failed, status: 'completed' },
        { id: '2', role: 'assistant', content: 'A small step.', status: 'completed' },
      ],
    })
    await retryButton.trigger('click')
    await flushPromises()
    expect(api.send.mock.calls[0][1].request_id).toBe('kept-request')
    expect(chat.retry).toBeNull()
    wrapper.unmount()
    vi.restoreAllMocks()
  })
  it('continues the conversation when character preferences change', () => {
    const auth = useAuthStore(),
      chat = useConversationStore()
    auth.user = {
      id: 'a',
      ai_enabled: true,
      ai_context_enabled: false,
      assistant_preset: 'sebastian',
    }
    chat.current = { id: 'conversation' }
    chat.messages = [{ id: '1', content: 'Retain me' }]
    chat.open = true
    auth.user = {
      ...auth.user,
      assistant_preset: 'luna',
      assistant_name: 'Luna',
      assistant_personality: 'friendly',
    }
    expect(chat.current.id).toBe('conversation')
    expect(chat.messages[0].content).toBe('Retain me')
    expect(chat.open).toBe(true)
  })
  it('sends one allowed suggestion automatically after loading history', async () => {
    useAuthStore().user = { id: 'a', ai_enabled: true }
    api.list.mockResolvedValue({ data: [] })
    api.usage.mockResolvedValue({ data: {} })
    api.create.mockResolvedValue({ data: { id: 'new' } })
    api.send.mockResolvedValue({ data: [] })
    const chat = useConversationStore(),
      pending = chat.show('plan_today')
    await chat.show('plan_today')
    await pending
    expect(api.create).toHaveBeenCalledTimes(1)
    expect(api.send).toHaveBeenCalledTimes(1)
    expect(api.send.mock.calls[0][1].content).toBe('Help me plan today.')
  })
  it('never generates from opening the assistant without a suggestion', async () => {
    useAuthStore().user = { id: 'a', ai_enabled: true }
    api.list.mockResolvedValue({ data: [] })
    api.usage.mockResolvedValue({ data: {} })
    await useConversationStore().show()
    expect(api.create).not.toHaveBeenCalled()
    expect(api.send).not.toHaveBeenCalled()
  })
  it('allows a failed initial history load to be retried', async () => {
    useAuthStore().user = { id: 'a', ai_enabled: true }
    api.list.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ data: [] })
    api.usage.mockResolvedValue({ data: {} })
    const chat = useConversationStore()
    await chat.show()
    expect(chat.historyLoaded).toBe(false)
    await chat.show()
    expect(chat.historyLoaded).toBe(true)
    expect(chat.error).toBe('')
  })
  it('formats lists and code without enabling HTML or model links', () => {
    expect(
      assistantBlocks(
        '## Next step\n\n- **One** thing\n- Two\n\n1. Rest\n2. Review\n\n```js\nalert(1)\n```',
      ).map((block) => block.type),
    ).toEqual(['heading', 'ul', 'ol', 'code'])
  })
  it('sends once while pending and retries with the original identifier', async () => {
    useAuthStore().user = { id: 'a', ai_enabled: true }
    const chat = useConversationStore()
    chat.current = { id: 'owned-conversation' }
    chat.draft = 'A fictional example'
    let reject
    api.send.mockImplementationOnce(
      () =>
        new Promise((_, r) => {
          reject = r
        }),
    )
    const pending = chat.send()
    await chat.send()
    expect(api.send).toHaveBeenCalledTimes(1)
    const first = api.send.mock.calls[0][1]
    reject(new Error('Connection interrupted'))
    await pending
    expect(chat.messages[0].content).toBe(first.content)
    api.send.mockResolvedValueOnce({
      data: [
        { id: '1', role: 'user', content: first.content, status: 'completed' },
        { id: '2', role: 'assistant', content: 'One step.' },
      ],
    })
    await chat.send(true)
    expect(api.send.mock.calls[1][1].request_id).toBe(first.request_id)
    expect(chat.retry).toBeNull()
    expect(chat.messages).toHaveLength(2)
  })
  it('discards a response when the account changes', async () => {
    const auth = useAuthStore(),
      chat = useConversationStore()
    auth.user = { id: 'a', ai_enabled: true }
    chat.current = { id: 'a-conversation' }
    chat.draft = 'Fictional example'
    let resolve
    api.send.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r
        }),
    )
    const pending = chat.send()
    auth.user = { id: 'b', ai_enabled: true }
    resolve({ data: [{ id: 'a-private', role: 'assistant', content: 'Private A' }] })
    await pending
    expect(chat.messages).toEqual([])
    expect(chat.current).toBeNull()
    expect(chat.open).toBe(false)
  })
  it('never turns model HTML or URLs into active content', () => {
    const wrapper = mount(ChatMessage, {
      props: {
        assistantName: 'Luna',
        message: {
          role: 'assistant',
          content:
            '**One step** <img src=x onerror=alert(1)> https://example.test\n```js\n<script>alert(1)</script>\n```',
        },
      },
    })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.findAll('strong').map((x) => x.text())).toContain('One step')
    expect(wrapper.find('code').text()).toContain('<script>')
  })
})
