const LABELS: Record<string, string> = {
  dashboard: 'Home dashboard',
  attendance: 'Attendance register',
  employees: 'Employees',
  salary: 'Salary & payroll',
  reports: 'Reports',
  requests: 'Requests',
  expenses: 'Expenses',
  settings: 'Workspace settings',
  organization: 'Company & sites',
  users: 'Team users',
  audit: 'Audit history',
  payroll: 'Payroll',
  warehouses: 'Sites',
}

export function friendlyPermissionLabel(code: string) {
  const key = code.trim().toLowerCase()
  if (LABELS[key]) return LABELS[key]
  return key.replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function friendlyPermissionList(codes: string[]) {
  if (!codes.length) return 'Standard admin access'
  return codes.map(friendlyPermissionLabel).join(', ')
}
export function groupedPermissions(codes: string[]) {
  const groups = new Map<string, Set<string>>()
  for (const code of codes) {
    const [feature, ...actions] = code.toLowerCase().split(':')
    const label = friendlyPermissionLabel(feature === 'org' ? 'organization' : feature)
    const group = groups.get(label) ?? new Set<string>()
    group.add(actions.length ? friendlyPermissionLabel(actions.join(' ')) : 'Access')
    groups.set(label, group)
  }
  return Array.from(groups, ([label, actions]) => ({ label, actions: Array.from(actions) }))
}
