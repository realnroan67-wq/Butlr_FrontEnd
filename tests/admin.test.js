import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createAuthRepository } from '../src/repositories/authRepository'
import { accountStatistics, filterAccounts } from '../src/services/adminService'
import UserManagementTable from '../src/components/admin/UserManagementTable.vue'
function memory() {
  const values = new Map()
  return {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
    values,
  }
}
function setup() {
  const local = memory(),
    session = memory(),
    repo = createAuthRepository(local, session, () => Date.parse('2026-12-10T00:00:00Z'))
  return { local, session, repo }
}
const login = { email: 'admin@butlr.test', password: 'DemoOnly123!' }
describe('administration provider', () => {
  it('rejects guests and ordinary users for reads and status mutations', async () => {
    const { repo } = setup()
    await expect(repo.adminSnapshot()).rejects.toThrow('administrator')
    await repo.login({ ...login, email: 'user@butlr.test' })
    await expect(repo.adminSnapshot()).rejects.toThrow('administrator')
    await expect(
      repo.setAccountStatus({ id: 'demo-admin', status: 'suspended', expected_status: 'active' }),
    ).rejects.toThrow('administrator')
  })
  it('returns only account metadata and preserves private work during status changes', async () => {
    const { repo, local } = setup()
    local.setItem('butlr:v1:users:demo-user', 'private task content')
    await repo.login(login)
    const snapshot = await repo.adminSnapshot()
    expect(snapshot.users).toHaveLength(2)
    expect(snapshot.users[0]).not.toHaveProperty('assistant_name')
    expect(snapshot.users[0]).not.toHaveProperty('avatar_reference')
    expect(JSON.stringify(snapshot)).not.toContain('private task content')
    await repo.setAccountStatus({
      id: 'demo-user',
      status: 'suspended',
      expected_status: 'active',
      actor_id: 'spoof',
    })
    expect(local.getItem('butlr:v1:users:demo-user')).toBe('private task content')
    const after = await repo.adminSnapshot()
    expect(after.events[0]).toMatchObject({
      actor_id: 'demo-admin',
      target_id: 'demo-user',
      from: 'active',
      to: 'suspended',
    })
    expect(accountStatistics(after.users)).toMatchObject({ total: 2, active: 1, suspended: 1 })
  })
  it('rejects self changes, invalid states, missing targets, no-ops and stale confirmations', async () => {
    const { repo } = setup()
    await repo.login(login)
    await expect(
      repo.setAccountStatus({ id: 'demo-admin', status: 'suspended', expected_status: 'active' }),
    ).rejects.toThrow('own account')
    await expect(
      repo.setAccountStatus({ id: 'demo-user', status: 'deleted', expected_status: 'active' }),
    ).rejects.toThrow('valid')
    await expect(
      repo.setAccountStatus({ id: 'missing', status: 'suspended', expected_status: 'active' }),
    ).rejects.toThrow('not found')
    await expect(
      repo.setAccountStatus({ id: 'demo-user', status: 'active', expected_status: 'active' }),
    ).rejects.toThrow('already')
    await expect(
      repo.setAccountStatus({ id: 'demo-user', status: 'suspended', expected_status: 'suspended' }),
    ).rejects.toThrow('changed')
  })
  it('invalidates remembered and tab sessions even if reactivated before they are checked', async () => {
    const { repo, local } = setup(),
      tab = memory(),
      target = createAuthRepository(local, tab)
    await target.login({ ...login, email: 'user@butlr.test' })
    await repo.login(login)
    await repo.setAccountStatus({ id: 'demo-user', status: 'suspended', expected_status: 'active' })
    await expect(target.login({ ...login, email: 'user@butlr.test' })).rejects.toThrow(
      'unavailable',
    )
    await repo.setAccountStatus({ id: 'demo-user', status: 'active', expected_status: 'suspended' })
    expect(await target.currentUser()).toBeNull()
    await target.login({ ...login, email: 'user@butlr.test', remember: true })
    await repo.setAccountStatus({ id: 'demo-user', status: 'suspended', expected_status: 'active' })
    expect(await createAuthRepository(local, memory()).currentUser()).toBeNull()
  })
  it('does not publish or audit a failed write', async () => {
    const { repo, local } = setup()
    await repo.login(login)
    local.setItem = () => {
      throw new Error('quota')
    }
    await expect(
      repo.setAccountStatus({ id: 'demo-user', status: 'suspended', expected_status: 'active' }),
    ).rejects.toThrow('Could not save')
    const result = await repo.adminSnapshot()
    expect(result.events).toHaveLength(0)
    expect(result.users.find((u) => u.id === 'demo-user').account_status).toBe('active')
  })
  it('retains status history when profiles and registration save account data', async () => {
    const { repo } = setup()
    await repo.login(login)
    await repo.setAccountStatus({ id: 'demo-user', status: 'suspended', expected_status: 'active' })
    await repo.updateAccountProfile({
      name: 'Operations',
      role: 'user',
      account_status: 'suspended',
    })
    expect((await repo.currentUser()).role).toBe('admin')
    await repo.register({
      name: 'New',
      email: 'new@butlr.test',
      password: 'DemoOnly123!',
      password_confirmation: 'DemoOnly123!',
    })
    await repo.login(login)
    expect((await repo.adminSnapshot()).events).toHaveLength(1)
  })
  it('does not overwrite malformed history', async () => {
    const { repo, local } = setup()
    await repo.login(login)
    const raw = JSON.stringify({
      schema_version: 1,
      users: [
        {
          id: 'demo-admin',
          name: 'Admin',
          email: login.email,
          role: 'admin',
          account_status: 'active',
        },
      ],
      status_events: 'broken',
    })
    local.setItem('butlr:auth:v1', raw)
    await expect(repo.adminSnapshot()).rejects.toThrow('damaged')
    expect(local.getItem('butlr:auth:v1')).toBe(raw)
  })
})
describe('account presentation', () => {
  const users = [
    { id: 'a', name: 'Admin', email: 'admin@butlr.test', role: 'admin', account_status: 'active' },
    { id: 'u', name: 'Alex', email: 'alex@butlr.test', role: 'user', account_status: 'suspended' },
  ]
  it('combines search, status and role without changing source', () => {
    expect(
      filterAccounts(users, { search: ' ALEX ', status: 'suspended', role: 'user' }).map(
        (u) => u.id,
      ),
    ).toEqual(['u'])
    expect(filterAccounts(users, { search: 'missing' })).toEqual([])
    expect(accountStatistics(users)).toEqual({
      total: 2,
      active: 1,
      suspended: 1,
      administrators: 1,
    })
    expect(users[0].id).toBe('a')
  })
  it('protects the current account and emits only a confirmation request for others', async () => {
    const wrapper = mount(UserManagementTable, { props: { users, actorId: 'a' } })
    expect(wrapper.text()).toContain('Your account · Protected')
    expect(wrapper.findAll('button')).toHaveLength(1)
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('change-status')[0][0].id).toBe('u')
    expect(wrapper.findAll('th[scope="col"]')).toHaveLength(5)
  })
})
