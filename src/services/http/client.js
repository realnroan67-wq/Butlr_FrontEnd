export class ApiError extends Error {
  constructor(message, status = 0, code = 'network_error', errors = {}) {
    super(message)
    Object.assign(this, { status, code, errors })
  }
}
export function createHttpClient({
  baseUrl = '/backend',
  fetchImpl = (...args) => fetch(...args),
  cookie = () => document.cookie,
  onUnauthorized = () => {},
  requestTimeoutMs = 30000,
  sessionTimeoutMs = 75000,
} = {}) {
  const base = baseUrl.replace(/\/$/, '')
  let csrf = null
  async function timed(operation, timeoutMs, mutation = false) {
    const controller = new AbortController()
    let timer
    try {
      return await Promise.race([
        operation(controller.signal),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(
              new ApiError(
                mutation
                  ? 'The request timed out. It may have been saved. Refresh before trying again.'
                  : 'The server is taking too long to respond. It may be waking up. Please try again.',
                0,
                'request_timeout',
              ),
            )
            controller.abort()
          }, timeoutMs)
        }),
      ])
    } finally {
      clearTimeout(timer)
    }
  }
  const token = () => {
    const value = cookie()
      .split(';')
      .map((v) => v.trim())
      .find((v) => v.startsWith('XSRF-TOKEN='))
    try {
      return value ? decodeURIComponent(value.slice(11)) : ''
    } catch {
      return ''
    }
  }
  async function bootstrap() {
    if (!csrf)
      csrf = timed(
        (signal) =>
          fetchImpl(base + '/sanctum/csrf-cookie', {
            credentials: 'include',
            headers: { Accept: 'application/json' },
            signal,
          }),
        sessionTimeoutMs,
      )
        .then((r) => {
          if (!r.ok) throw new ApiError('Could not establish a secure session.', r.status)
        })
        .finally(() => {
          csrf = null
        })
    return csrf
  }
  async function request(path, { method = 'GET', body } = {}, retry = true) {
    if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\'))
      throw new ApiError('Invalid API path.', 0, 'invalid_path')
    const mutation = !['GET', 'HEAD'].includes(method)
    try {
      if (mutation && !token()) await bootstrap()
      const { response, payload } = await timed(
        async (signal) => {
          const response = await fetchImpl(base + path, {
            method,
            signal,
            credentials: 'include',
            headers: {
              Accept: 'application/json',
              ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
              ...(mutation ? { 'X-XSRF-TOKEN': token() } : {}),
            },
            ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
          })
          let payload = null
          if (response.status !== 204 && response.status !== 419) {
            try {
              payload = await response.json()
            } catch {
              throw new ApiError(
                'The server returned an invalid response. Check the API connection.',
                response.status,
                'invalid_response',
              )
            }
          }
          return { response, payload }
        },
        path === '/api/user' ? sessionTimeoutMs : requestTimeoutMs,
        mutation,
      )
      if (response.status === 419 && retry) {
        await bootstrap()
        return request(path, { method, body }, false)
      }
      if (!response.ok) {
        const fields = payload?.errors || {},
          first = Object.values(fields)
            .flat()
            .find((v) => typeof v === 'string')
        const error = new ApiError(
          first || payload?.message || 'The request could not be completed.',
          response.status,
          payload?.code || 'request_error',
          fields,
        )
        if (response.status === 401 && path !== '/api/user' && path !== '/login') onUnauthorized()
        throw error
      }
      return payload
    } catch (error) {
      if (error instanceof ApiError) throw error
      throw new ApiError(
        'The server could not be reached. Check your connection and retry. No automatic retry was performed.',
      )
    }
  }
  return { request, bootstrap }
}
export const httpClient = createHttpClient({
  baseUrl: import.meta.env.VITE_API_URL || '/backend',
  onUnauthorized: () => window.dispatchEvent(new Event('butlr:session-expired')),
})
