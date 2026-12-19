import { httpClient } from '../services/http/client'
import { httpMode } from '../constants/persistence'

// SECURITY: Provider credentials and prompts belong exclusively to Laravel.
export function createAssistantRepository(client = httpClient) {
  const request = async (path, options) => await client.request('/api/assistant' + path, options)
  return {
    briefing: (timezone, generate = false) =>
      request(
        generate ? '/briefing/refresh' : '/briefing?timezone=' + encodeURIComponent(timezone),
        generate ? { method: 'POST', body: { timezone } } : undefined,
      ),
    list: (page = 1) => request('/conversations?page=' + page),
    create: (body) => request('/conversations', { method: 'POST', body }),
    messages: (id, page = 1) =>
      request('/conversations/' + encodeURIComponent(id) + '/messages?page=' + page),
    send: (id, body) =>
      request('/conversations/' + encodeURIComponent(id) + '/messages', { method: 'POST', body }),
    rename: (id, title) =>
      request('/conversations/' + encodeURIComponent(id), { method: 'PATCH', body: { title } }),
    remove: (id) => request('/conversations/' + encodeURIComponent(id), { method: 'DELETE' }),
    clear: () => request('/conversations', { method: 'DELETE', body: { confirmation: 'DELETE' } }),
    usage: () => request('/usage'),
  }
}
export const assistantRepository = httpMode
  ? createAssistantRepository()
  : new Proxy(
      {},
      {
        get: () => async () => {
          throw new Error(
            'AI assistance requires the server connection. Demo mode does not contact Gemini.',
          )
        },
      },
    )
