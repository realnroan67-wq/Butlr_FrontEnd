import { describe, it, expect, vi } from 'vitest'
import { createHttpClient } from '../src/services/http/client'
import {
  allPages,
  createHttpTaskRepository,
  createHttpAuthRepository,
} from '../src/repositories/httpRepositories'
const response = (status, data) => ({ status, ok: status < 400, json: async () => data })
describe('cookie HTTP boundary', () => {
  it('bounds a stalled mutation without replaying it or accepting its late response', async () => {
    vi.useFakeTimers()
    try {
      let signal
      const fetchImpl = vi.fn((url, options) => {
        signal = options.signal
        return new Promise(() => {})
      })
      const client = createHttpClient({
        fetchImpl,
        cookie: () => 'XSRF-TOKEN=x',
        requestTimeoutMs: 50,
      })
      const pending = client.request('/api/profile', { method: 'PATCH', body: { name: 'Saved?' } })
      const assertion = expect(pending).rejects.toMatchObject({
        code: 'request_timeout',
        message: expect.stringContaining('may have been saved'),
      })
      await vi.advanceTimersByTimeAsync(50)
      await assertion
      expect(signal.aborted).toBe(true)
      expect(fetchImpl).toHaveBeenCalledOnce()
    } finally {
      vi.useRealTimers()
    }
  })
  it('bounds response decoding as well as the initial fetch', async () => {
    vi.useFakeTimers()
    try {
      const client = createHttpClient({
        fetchImpl: async () => ({ status: 200, ok: true, json: () => new Promise(() => {}) }),
        requestTimeoutMs: 50,
      })
      const assertion = expect(client.request('/api/tasks')).rejects.toMatchObject({
        code: 'request_timeout',
      })
      await vi.advanceTimersByTimeAsync(50)
      await assertion
    } finally {
      vi.useRealTimers()
    }
  })
  it('shares and releases a timed-out CSRF bootstrap without starting a mutation', async () => {
    vi.useFakeTimers()
    try {
      const fetchImpl = vi.fn(() => new Promise(() => {}))
      const client = createHttpClient({ fetchImpl, cookie: () => '', sessionTimeoutMs: 50 })
      const first = expect(client.request('/login', { method: 'POST' })).rejects.toMatchObject({
        code: 'request_timeout',
      })
      const second = expect(client.request('/login', { method: 'POST' })).rejects.toMatchObject({
        code: 'request_timeout',
      })
      await vi.advanceTimersByTimeAsync(50)
      await Promise.all([first, second])
      expect(fetchImpl).toHaveBeenCalledOnce()
      fetchImpl.mockResolvedValue(response(204))
      await client.bootstrap()
      expect(fetchImpl).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })
  it('bootstraps CSRF and uses fresh rotated cookies on a single 419 retry', async () => {
    let cookie = '',
      mutations = 0
    const fetchImpl = vi.fn(async (url, options) => {
      if (url.endsWith('/sanctum/csrf-cookie')) {
        cookie = 'XSRF-TOKEN=' + (mutations ? 'new%3Dtoken' : 'first')
        return response(204)
      }
      mutations++
      expect(options.credentials).toBe('include')
      expect(options.headers['X-XSRF-TOKEN']).toBe(mutations === 1 ? 'first' : 'new=token')
      return response(mutations === 1 ? 419 : 201, { data: { id: 'created' } })
    })
    const client = createHttpClient({ fetchImpl, cookie: () => cookie })
    expect(
      (await client.request('/api/tasks', { method: 'POST', body: { title: 'One' } })).data.id,
    ).toBe('created')
    expect(fetchImpl).toHaveBeenCalledTimes(4)
  })
  it('never retries an uncertain mutation and caps CSRF retries', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('offline'))
    await expect(
      createHttpClient({ fetchImpl, cookie: () => 'XSRF-TOKEN=x' }).request('/api/tasks', {
        method: 'POST',
        body: {},
      }),
    ).rejects.toThrow('No automatic retry')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const denied = vi.fn(async (url) =>
      response(url.includes('csrf-cookie') ? 204 : 419, { message: 'Expired' }),
    )
    await expect(
      createHttpClient({ fetchImpl: denied, cookie: () => 'XSRF-TOKEN=x' }).request('/api/tasks', {
        method: 'POST',
      }),
    ).rejects.toMatchObject({ status: 419 })
    expect(denied).toHaveBeenCalledTimes(3)
  })
  it('exposes validation/conflict errors and reports expired resource sessions', async () => {
    const expired = vi.fn()
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(response(422, { errors: { title: ['Enter a title.'] } }))
      .mockResolvedValueOnce(response(409, { message: 'Reload task.' }))
      .mockResolvedValueOnce(response(401, { message: 'Sign in.' }))
    const client = createHttpClient({ fetchImpl, onUnauthorized: expired })
    await expect(client.request('/api/tasks')).rejects.toMatchObject({
      status: 422,
      message: 'Enter a title.',
    })
    await expect(client.request('/api/tasks')).rejects.toMatchObject({
      status: 409,
      message: 'Reload task.',
    })
    await expect(client.request('/api/tasks')).rejects.toMatchObject({ status: 401 })
    expect(expired).toHaveBeenCalledOnce()
  })
  it('rejects malformed responses and remote paths', async () => {
    const client = createHttpClient({
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw Error('html')
        },
      }),
    })
    await expect(client.request('/api/tasks')).rejects.toMatchObject({ code: 'invalid_response' })
    await expect(client.request('//evil.test')).rejects.toMatchObject({ code: 'invalid_path' })
  })
})
const page = (data, total = data.length, n = 1, last = 1) => ({
  data,
  meta: { page: n, last_page: last, total, per_page: 100 },
})
describe('repository integration', () => {
  it('rejects equal-count edits between pages using the workspace snapshot', async () => {
    const a = page([{ id: 'a', user_id: '1' }], 2, 1, 2),
      b = page([{ id: 'b', user_id: '1' }], 2, 2, 2)
    a.meta.snapshot = '10'
    b.meta.snapshot = '11'
    await expect(
      allPages(
        { request: vi.fn().mockResolvedValueOnce(a).mockResolvedValueOnce(b) },
        '/api/tasks',
        '1',
      ),
    ).rejects.toThrow('Data changed')
  })
  it('rejects task/category/read-state snapshots from different workspace revisions', async () => {
    const auth = { currentUser: async () => ({ id: '1', role: 'user' }) }
    const request = async (path) =>
      path === '/api/notifications/read'
        ? { data: {}, meta: { snapshot: '2' } }
        : { ...page([]), meta: { ...page([]).meta, snapshot: '1' } }
    await expect(createHttpTaskRepository(auth, { request }).list()).rejects.toThrow('Data changed')
  })
  it('loads every page and fails closed for incomplete, changed or foreign snapshots', async () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({ id: String(i), user_id: '1' }))
    const client = {
      request: vi
        .fn()
        .mockResolvedValueOnce(page(rows.slice(0, 100), 101, 1, 2))
        .mockResolvedValueOnce(page(rows.slice(100), 101, 2, 2)),
    }
    expect(await allPages(client, '/api/tasks', '1')).toHaveLength(101)
    for (const data of [
      page([rows[0]], 2),
      page([{ id: 'other', user_id: '2' }]),
      page([rows[0], rows[0]]),
    ])
      await expect(allPages({ request: async () => data }, '/api/tasks', '1')).rejects.toThrow()
    await expect(
      allPages(
        {
          request: vi
            .fn()
            .mockResolvedValueOnce(page([rows[0]], 2, 1, 2))
            .mockResolvedValueOnce(page([rows[1]], 3, 2, 2)),
        },
        '/api/tasks',
        '1',
      ),
    ).rejects.toThrow('Data changed')
  })
  it('sends allowlisted edits, versions, numeric estimates and owner-bound category versions', async () => {
    let id = '1'
    const auth = { currentUser: async () => ({ id, role: 'user' }) }
    const request = vi.fn(async (path) =>
      path.includes('/categories?')
        ? page([{ id: 'cat', user_id: id, updated_at: 'v1' }])
        : path.includes('/tasks?')
          ? page([])
          : path === '/api/notifications/read'
            ? { data: {} }
            : { data: { id: 'saved' } },
    )
    const repo = createHttpTaskRepository(auth, { request })
    await repo.list()
    await repo.save(
      {
        title: 'A',
        user_id: 'attacker',
        status: 'completed',
        estimated_minutes: '30',
        updated_at: 'v2',
      },
      'task',
    )
    expect(request).toHaveBeenLastCalledWith('/api/tasks/task', {
      method: 'PATCH',
      body: { title: 'A', estimated_minutes: 30, expected_updated_at: 'v2' },
    })
    await repo.saveCategory({ name: 'C', color: '#123456' }, 'cat')
    expect(request.mock.lastCall[1].body.expected_updated_at).toBe('v1')
    id = '2'
    await expect(repo.saveCategory({ name: 'Stale' }, 'cat')).rejects.toThrow('Reload categories')
  })
  it('auth adapters never send privileged registration fields and only absorb unauthenticated identities', async () => {
    const request = vi.fn(async () => ({ data: { id: '1' } }))
    const repo = createHttpAuthRepository({ request })
    await repo.register({
      name: 'A',
      email: 'a@test.test',
      password: 'StrongPassword123',
      password_confirmation: 'StrongPassword123',
      role: 'admin',
    })
    expect(request.mock.lastCall[1].body).not.toHaveProperty('role')
    await repo.updateProfile({ name: 'A', dashboard_background: 'midnight_city' })
    expect(request.mock.lastCall[1].body).not.toHaveProperty('assistant_name')
    request.mockRejectedValueOnce({ status: 401 })
    expect(await repo.currentUser()).toBeNull()
    request.mockRejectedValueOnce(new Error('offline'))
    await expect(repo.currentUser()).rejects.toThrow('offline')
  })
})
