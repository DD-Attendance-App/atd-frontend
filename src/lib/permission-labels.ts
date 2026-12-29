const LABELS: Record<string, string> = {
  'attendance:view': 'View attendance',
  'attendance:edit': 'Mark attendance',
  'employees:view': 'View employees',
  'employees:edit': 'Manage employees',
  'salary:view': 'View salary',
  'salary:edit': 'Edit salary',
  'salary:pay': 'Record payments',
  'reports:view': 'View reports',
  'settings:view': 'View settings',
  'settings:edit': 'Edit workspace settings',
  'requests:view': 'View requests',
  'requests:review': 'Review requests',
  'expenses:view': 'View expenses',
  'expenses:edit': 'Manage expenses',
  'organization:view': 'View organization',
  'organization:edit': 'Manage organization',
}

export function friendlyPermission(code: string): string {
  return LABELS[code] ?? code.replace(/[_:]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function summarizePermissions(opts: {
  is_super_admin?: boolean
  permissions?: string[]
  company_role?: string | null
}): string {
  if (opts.is_super_admin) return 'Owner · Full access'
  const role = opts.company_role?.replace(/[_-]+/g, ' ')
  if (role) {
    const titled = role.replace(/\b\w/g, c => c.toUpperCase())
    const n = opts.permissions?.length ?? 0
    return n ? `${titled} · ${n} permissions` : titled
  }
  const n = opts.permissions?.length ?? 0
  return n ? `Administrator · ${n} permissions` : 'Administrator'
}