export function accountStatistics(users) {
  return {
    total: users.length,
    active: users.filter((u) => u.account_status === 'active').length,
    suspended: users.filter((u) => u.account_status === 'suspended').length,
    administrators: users.filter((u) => u.role === 'admin').length,
  }
}
export function filterAccounts(users, { search = '', status = '', role = '' } = {}) {
  const needle = search.trim().toLowerCase()
  return users
    .filter(
      (user) =>
        (!needle || `${user.name} ${user.email}`.toLowerCase().includes(needle)) &&
        (!status || user.account_status === status) &&
        (!role || user.role === role),
    )
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
}
