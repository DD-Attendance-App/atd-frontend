import {
  Building2, CalendarCheck, ClipboardList, FileSpreadsheet, IndianRupee, LayoutGrid,
  MoreHorizontal, Palette, Settings, Users, Wallet,
} from 'lucide-react'
import type { AppNavItem } from '../components/MobileShell'

export const ADMIN_TAB_NAV: AppNavItem[] = [
  { id: 'home', label: 'Home', icon: LayoutGrid, to: '/admin', end: true },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, to: '/admin/attendance' },
  { id: 'salary', label: 'Salary', icon: IndianRupee, to: '/admin/salary' },
  { id: 'employees', label: 'Employees', icon: Users, to: '/admin/employees' },
  { id: 'more', label: 'More', icon: MoreHorizontal, to: '/admin/settings', action: 'more' },
]

export const ADMIN_MORE_LINKS = [
  { to: '/admin/expenses', label: 'Expenses', icon: Wallet },
  { to: '/admin/requests', label: 'Requests', icon: ClipboardList },
  { to: '/admin/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/admin/organization', label: 'Organization', icon: Building2 },
  { to: '/admin/appearance', label: 'Appearance', icon: Palette },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
] as const

export function adminActiveTab(pathname: string): string {
  if (pathname === '/admin' || pathname === '/admin/onboarding') return 'home'
  if (pathname.startsWith('/admin/attendance')) return 'attendance'
  if (pathname.startsWith('/admin/salary')) return 'salary'
  if (pathname.startsWith('/admin/employees')) return 'employees'
  const moreRoots = ['/admin/expenses', '/admin/requests', '/admin/reports', '/admin/organization', '/admin/appearance', '/admin/settings']
  if (moreRoots.some(p => pathname === p || pathname.startsWith(p + '/'))) return 'more'
  return 'more'
}