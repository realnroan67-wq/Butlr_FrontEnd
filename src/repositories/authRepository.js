import { httpMode } from '../constants/persistence'
import { createHttpAuthRepository } from './httpRepositories'
import { validateAvatarReference } from '../services/avatarService'
// SECURITY: Development simulation only. Passwords are validated for form UX but
// never stored or checked against a credential database. Any valid demo password works.
export const DEMO_PASSWORD = 'DemoOnly123!'
const key = 'butlr:auth:v1'
const sessionKey = 'butlr:session:v1'
const versionKey = 'butlr:session-version:v1'
const seeds = [
  {
    id: 'demo-user',
    name: 'Charles',
    email: 'user@butlr.test',
    role: 'user',
    account_status: 'active',
    onboarding_completed: true,
    assistant_name: 'Butler',
  },
  {
    id: 'demo-admin',
    name: 'Administrator',
    email: 'admin@butlr.test',
    role: 'admin',
    account_status: 'active',
    onboarding_completed: true,
  },
]
const fail = (message) => {
  throw new Error(message)
}
export function createAuthRepository(local, session, now = Date.now) {
  let resetIntent = null
  const readState = () => {
    try {
      const raw = local.getItem(key)
      if (!raw) return { users: structuredClone(seeds), status_events: [] }
      const value = JSON.parse(raw)
      if (
        value.schema_version !== 1 ||
        !Array.isArray(value.users) ||
        !value.users.every(
          (u) =>
            typeof u.id === 'string' &&
            typeof u.email === 'string' &&
            typeof u.name === 'string' &&
            ['user', 'admin'].includes(u.role) &&
            ['active', 'suspended'].includes(u.account_status),
        )
      )
        fail('Invalid schema')
      if (
        new Set(value.users.map((u) => u.id)).size !== value.users.length ||
        new Set(value.users.map((u) => u.email.toLowerCase())).size !== value.users.length ||
        !value.users.every(
          (u) =>
            u.session_version === undefined ||
            (Number.isInteger(u.session_version) && u.session_version >= 0),
        )
      )
        fail('Invalid accounts')
      if (
        value.status_events !== undefined &&
        (!Array.isArray(value.status_events) ||
          !value.status_events.every(
            (e) =>
              e &&
              typeof e.id === 'string' &&
              typeof e.actor_id === 'string' &&
              typeof e.target_id === 'string' &&
              ['active', 'suspended'].includes(e.to) &&
              ['active', 'suspended'].includes(e.from) &&
              Number.isFinite(Date.parse(e.at)),
          ))
      )
        fail('Invalid history')
      return { users: value.users, status_events: value.status_events || [] }
    } catch {
      return fail(
        'Demo account storage is unavailable or damaged. Restore browser storage before retrying; no data was overwritten.',
      )
    }
  }
  const read = () => readState().users
  const save = (users, event = null) => {
    const events = readState().status_events
    try {
      local.setItem(
        key,
        JSON.stringify({
          schema_version: 1,
          users,
          status_events: event ? [...events, event] : events,
        }),
      )
    } catch {
      fail('Could not save demo account data. Check browser storage space and permissions.')
    }
  }
  const validate = ({ email, password, password_confirmation }, confirmation = false) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email?.trim() ?? ''))
      fail('Enter a valid email address.')
    if (typeof password !== 'string' || password.length < 8)
      fail('Use a demonstration password of at least 8 characters.')
    if (confirmation && password !== password_confirmation) fail('Passwords must match.')
  }
  const currentUser = async () => {
    const source = session.getItem(sessionKey) ? session : local
    const id = source.getItem(sessionKey)
    const user = id ? read().find((u) => u.id === id) : null
    if (
      id &&
      (!user ||
        user.account_status !== 'active' ||
        Number(source.getItem(versionKey) || 0) !== (user.session_version || 0))
    ) {
      source.removeItem(sessionKey)
      source.removeItem(versionKey)
      return null
    }
    return user?.account_status === 'active' ? user : null
  }
  const establish = (user, remember) => {
    // DATA CONTRACT: Persist only a non-secret demo ID. This provides no security.
    const target = remember ? local : session
    target.setItem(sessionKey, user.id)
    target.setItem(versionKey, String(user.session_version || 0))
    ;(remember ? session : local).removeItem(sessionKey)
    ;(remember ? session : local).removeItem(versionKey)
    return user
  }
  return {
    currentUser,
    async adminSnapshot() {
      const actor = await currentUser()
      if (actor?.role !== 'admin') fail('An active administrator demo account is required.')
      const state = readState()
      // SECURITY: Allowlist account metadata. Never expose assistant settings,
      // avatars, task envelopes, documents or credentials through administration.
      return {
        users: state.users.map(
          ({ id, name, email, role, account_status, created_at, updated_at }) => ({
            id,
            name,
            email,
            role,
            account_status,
            created_at: created_at || null,
            updated_at: updated_at || null,
          }),
        ),
        events: state.status_events.map(({ id, actor_id, target_id, from, to, at }) => ({
          id,
          actor_id,
          target_id,
          from,
          to,
          at,
        })),
      }
    },
    async setAccountStatus({ id, status, expected_status }) {
      const actor = await currentUser()
      if (actor?.role !== 'admin') fail('An active administrator demo account is required.')
      if (!['active', 'suspended'].includes(status)) fail('Choose a valid account status.')
      const users = read(),
        target = users.find((u) => u.id === id)
      if (!target) fail('Account not found.')
      if (target.id === actor.id) fail('You cannot change your own account status.')
      if (target.account_status !== expected_status)
        fail('This account changed. Reload accounts before retrying.')
      if (target.account_status === status) fail('The account already has that status.')
      if (
        status === 'suspended' &&
        target.role === 'admin' &&
        users.filter((u) => u.role === 'admin' && u.account_status === 'active').length <= 1
      )
        fail('The last active administrator cannot be suspended.')
      const at = new Date(now()).toISOString()
      const updated = {
        ...target,
        account_status: status,
        session_version: (target.session_version || 0) + 1,
        updated_at: at,
      }
      save(
        users.map((u) => (u.id === id ? updated : u)),
        {
          id: crypto.randomUUID(),
          actor_id: actor.id,
          target_id: id,
          from: target.account_status,
          to: status,
          at,
        },
      )
    },
    async updateAccountProfile({ name }) {
      const current = await currentUser(),
        trimmed = name?.trim()
      if (!current) fail('Sign in again to continue.')
      if (!trimmed || trimmed.length > 100) fail('Display name must contain 1–100 characters.')
      const user = { ...current, name: trimmed, updated_at: new Date(now()).toISOString() }
      save(read().map((u) => (u.id === user.id ? user : u)))
      return user
    },
    async login(input) {
      validate(input)
      const user = read().find((u) => u.email === input.email.trim().toLowerCase())
      if (!user || user.account_status !== 'active')
        fail(
          'Demo account unavailable. Register a demo account or use a listed demonstration identity.',
        )
      return establish(user, input.remember)
    },
    async register(input) {
      validate(input, true)
      const name = input.name?.trim()
      if (!name || name.length > 100) fail('Display name must contain 1–100 characters.')
      const users = read()
      const email = input.email.trim().toLowerCase()
      if (users.some((u) => u.email === email))
        fail('A demo account with that email already exists.')
      // SECURITY: Ignore all caller-provided role/status/owner fields.
      const user = {
        id: crypto.randomUUID(),
        name,
        email,
        role: 'user',
        account_status: 'active',
        onboarding_completed: false,
        assistant_name: 'Butler',
        avatar_reference: null,
        created_at: new Date(now()).toISOString(),
        updated_at: new Date(now()).toISOString(),
      }
      save([...users, user])
      return establish(user, false)
    },
    async logout() {
      session.removeItem(sessionKey)
      local.removeItem(sessionKey)
      session.removeItem(versionKey)
      local.removeItem(versionKey)
      resetIntent = null
    },
    async updateProfile(input) {
      const current = await currentUser()
      if (!current) fail('Sign in again to continue.')
      if (current.role !== 'user')
        fail('Personal assistant settings require an ordinary demo account.')
      const name = input.name?.trim()
      const assistant = input.assistant_name?.trim() || 'Butler'
      if (!name || name.length > 100 || assistant.length > 60)
        fail('Use a display name of 1–100 characters and assistant name of 1–60 characters.')
      const user = {
        ...current,
        name,
        assistant_name: assistant,
        avatar_reference: validateAvatarReference(input.avatar_reference ?? null),
        theme: input.theme ?? current.theme ?? 'light',
        onboarding_completed: true,
      }
      if (!['light', 'dark', 'system'].includes(user.theme)) fail('Choose a valid appearance.')
      save(read().map((u) => (u.id === user.id ? user : u)))
      return user
    },
    async requestReset(email) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) fail('Enter a valid email address.')
      // GUARDRAIL: In-memory single-use intent, not an emailed recovery credential.
      resetIntent = { expires: now() + 10 * 60 * 1000 }
    },
    async resetPassword(input) {
      if (!resetIntent || resetIntent.expires <= now())
        fail('Demo reset expired or unavailable. Start again from Forgot password.')
      validate(input, true)
      resetIntent = null
      // No password is saved or changed; real recovery belongs to Laravel.
    },
  }
}
// Resolve storage lazily so denied browser storage is handled by normal error paths.
const browserStorage = (name) => ({
  getItem: (key) => window[name].getItem(key),
  setItem: (key, value) => window[name].setItem(key, value),
  removeItem: (key) => window[name].removeItem(key),
})
const demoAuthRepository = createAuthRepository(
  browserStorage('localStorage'),
  browserStorage('sessionStorage'),
)

export const authRepository = httpMode ? createHttpAuthRepository() : demoAuthRepository
