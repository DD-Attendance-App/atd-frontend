import { Building2, LayoutDashboard, MoreHorizontal, Users } from 'lucide-react'
import type { AppNavItem } from '../components/MobileShell'

export const PLATFORM_TAB_NAV: AppNavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, to: '/platform', end: true },
  { id: 'companies', label: 'Companies', icon: Building2, to: '/platform/companies' },
  { id: 'users', label: 'Users', icon: Users, to: '/platform/users' },
  { id: 'more', label: 'More', icon: MoreHorizontal, to: '/platform/settings', action: 'more' },
]

export const PLATFORM_MORE_LINKS = [
  { to: '/platform/plans', label: 'Plans' },
  { to: '/platform/permissions', label: 'Permissions' },
  { to: '/platform/audit', label: 'Audit logs' },
  { to: '/platform/settings', label: 'Settings' },
] as const

export function platformMoreActive(pathname: string): boolean {
  return ['/platform/plans', '/platform/permissions', '/platform/audit', '/platform/settings', '/platform/appearance']
    .some(p => pathname === p || pathname.startsWith(p + '/'))
}