import { validatePreferencePatch } from '../services/personalizationService'
import { httpClient } from '../services/http/client'
export function createHttpAuthRepository(client = httpClient) {
  let user = null
  const unwrap = (result) => {
    user = result.data
    return user
  }
  return {
    async currentUser() {
      try {
        return unwrap(await client.request('/api/user'))
      } catch (error) {
        if ([401, 403].includes(error.status)) {
          user = null
          return null
        }
        throw error
      }
    },
    login: (input) =>
      client
        .request('/login', {
          method: 'POST',
          body: { email: input.email, password: input.password, remember: !!input.remember },
        })
        .then(unwrap),
    register: (input) =>
      client
        .request('/register', {
          method: 'POST',
          body: {
            name: input.name,
            email: input.email,
            password: input.password,
            password_confirmation: input.password_confirmation,
          },
        })
        .then(unwrap),
    async logout() {
      await client.request('/logout', { method: 'POST' })
      user = null
    },
    updateProfile: async (input) =>
      client
        .request('/api/profile', {
          method: 'PATCH',
          body: {
            ...input,
            ...validatePreferencePatch(input),
          },
        })
        .then(unwrap),
    updateAccountProfile: ({ name }) =>
      client.request('/api/profile', { method: 'PATCH', body: { name } }).then(unwrap),
    requestReset: (email) =>
      client.request('/forgot-password', { method: 'POST', body: { email } }),
    resetPassword: (input) =>
      client.request('/reset-password', {
        method: 'POST',
        body: {
          email: input.email,
          token: input.token,
          password: input.password,
          password_confirmation: input.password_confirmation,
        },
      }),
    requestVerification: () =>
      client.request('/email/verification-notification', { method: 'POST' }),
    verifyEmail: (path) => client.request(path),
    adminSnapshot: async () => ({
      users: await allPages(client, '/api/admin/users'),
      events: (await allPages(client, '/api/admin/status-events')).reverse(),
    }),
    setAccountStatus: (input) =>
      client.request('/api/admin/users/' + encodeURIComponent(input.id) + '/status', {
        method: 'PATCH',
        body: { status: input.status, expected_status: input.expected_status },
      }),
  }
}
export async function allPages(client, path, ownerId = null) {
  const rows = [],
    ids = new Set()
  let total = null,
    snapshot
  for (let page = 1; page <= 10000; page++) {
    const response = await client.request(
      path + (path.includes('?') ? '&' : '?') + 'per_page=100&page=' + page,
    )
    const meta = response?.meta
    if (
      !Array.isArray(response?.data) ||
      !Number.isInteger(meta?.total) ||
      meta.total < 0 ||
      meta.page !== page ||
      !Number.isInteger(meta.last_page) ||
      meta.last_page < page ||
      !Number.isInteger(meta.per_page) ||
      meta.per_page < 1
    )
      throw new Error('Invalid server pagination. Reload before continuing.')
    if (total !== null && total !== meta.total)
      throw new Error('Data changed while loading. Reload and retry.')
    if (
      meta.snapshot !== undefined &&
      (typeof meta.snapshot !== 'string' || !/^\d{1,20}$/.test(meta.snapshot))
    )
      throw new Error('Invalid workspace snapshot.')
    if (page === 1) snapshot = meta.snapshot
    else if (snapshot !== meta.snapshot)
      throw new Error('Data changed while loading. Reload and retry.')
    total = meta.total
    for (const item of response.data) {
      if (ids.has(item.id) || (ownerId !== null && String(item.user_id) !== String(ownerId)))
        throw new Error('The workspace response changed. Reload before continuing.')
      ids.add(item.id)
      rows.push(item)
    }
    if (page === meta.last_page) {
      if (rows.length !== total)
        throw new Error('The server returned an incomplete list. Reload and retry.')
      Object.defineProperty(rows, 'snapshot', { value: snapshot })
      return rows
    }
  }
  throw new Error('This workspace is too large to load in one view. Narrow your query.')
}
export function createHttpTaskRepository(auth, client = httpClient) {
  let ownerId = null,
    categories = new Map()
  async function owner() {
    const user = await auth.currentUser()
    if (!user || user.role !== 'user') throw new Error('Sign in with an ordinary account.')
    if (ownerId !== user.id) {
      ownerId = user.id
      categories = new Map()
    }
    return user.id
  }
  return {
    async list() {
      const id = await owner()
      const [tasks, list, state] = await Promise.all([
        allPages(client, '/api/tasks', id),
        allPages(client, '/api/categories', id),
        client.request('/api/notifications/read'),
      ])
      if (tasks.snapshot !== list.snapshot || tasks.snapshot !== state.meta?.snapshot)
        throw new Error('Data changed while loading. Reload and retry.')
      if (ownerId !== id) throw new Error('The account changed. Reload your workspace.')
      categories = new Map(list.map((c) => [c.id, c]))
      return { tasks, categories: list, notification_reads: state.data }
    },
    async save(input, id = null) {
      await owner()
      const body = Object.fromEntries(
        [
          'title',
          'description',
          'priority',
          'category_id',
          'due_at',
          'estimated_minutes',
          'progress_percentage',
        ]
          .filter((k) => k in input)
          .map((k) => [k, input[k]]),
      )
      if (body.estimated_minutes === '') body.estimated_minutes = null
      if (body.estimated_minutes !== null && body.estimated_minutes !== undefined)
        body.estimated_minutes = Number(body.estimated_minutes)
      if (id) body.expected_updated_at = input.updated_at
      return (
        await client.request('/api/tasks' + (id ? '/' + encodeURIComponent(id) : ''), {
          method: id ? 'PATCH' : 'POST',
          body,
        })
      ).data
    },
    async remove(id) {
      await owner()
      await client.request('/api/tasks/' + encodeURIComponent(id), { method: 'DELETE' })
    },
    async saveCategory(input, id = null) {
      await owner()
      const body = { name: input.name, color: input.color }
      if (id) {
        if (!categories.has(id)) throw new Error('Reload categories before editing.')
        body.expected_updated_at = categories.get(id).updated_at
      }
      return (
        await client.request('/api/categories' + (id ? '/' + encodeURIComponent(id) : ''), {
          method: id ? 'PATCH' : 'POST',
          body,
        })
      ).data
    },
    async removeCategory(id) {
      await owner()
      await client.request('/api/categories/' + encodeURIComponent(id), { method: 'DELETE' })
    },
    async markNotification(key, read = true) {
      await owner()
      await client.request('/api/notifications/read', { method: 'POST', body: { key, read } })
    },
    async exportData() {
      await owner()
      return JSON.stringify(await client.request('/api/workspace/export'), null, 2)
    },
    async reset() {
      await owner()
      await client.request('/api/workspace/reset', {
        method: 'POST',
        body: { confirmation: 'RESET' },
      })
      categories = new Map()
    },
  }
}
