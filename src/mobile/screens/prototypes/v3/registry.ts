import type { ComponentType } from 'react'
import {
  V3AdminAppearance, V3AdminAttendance, V3AdminAttendanceTypes, V3AdminDashboard, V3AdminEmployees,
  V3AdminMore, V3AdminProfile, V3AdminReports, V3AdminSalary, V3AdminSettings,
} from './admin-screens'
import {
  V3ForgotPassword, V3Login, V3Onboarding, V3Register, V3ResetPassword,
} from './auth-screens'
import {
  V3EmployeeAttendance, V3EmployeeDashboard, V3EmployeeMore, V3EmployeeRequests, V3EmployeeSalary,
} from './employee-screens'
import {
  V3PlatformAudit, V3PlatformCompanies, V3PlatformDashboard, V3PlatformMore, V3PlatformPermissions,
  V3PlatformPlans, V3PlatformUsers,
} from './platform-screens'
import {
  V3AuthKeyboard, V3DialogAppUpdate, V3DialogSignOut, V3DialogSuspendCompany, V3SheetBulkMark,
  V3StateEmpty, V3StateError, V3StateLoading, V3StateOffline,
} from './state-screens'

export type PrototypeRole = 'admin' | 'employee' | 'platform' | 'shared'

export type PrototypeScreenId = string

export type PrototypeScreenEntry = {
  id: PrototypeScreenId
  label: string
  role: PrototypeRole
  render: ComponentType
  group?: string
}

export const PROTOTYPE_SCREENS_V3: PrototypeScreenEntry[] = [
  // Shared auth
  { id: 'login-admin', role: 'shared', group: 'Auth', label: 'Login · Administrator', render: () => V3Login({ activeTab: 'admin', filled: true }) },
  { id: 'login-employee', role: 'shared', group: 'Auth', label: 'Login · Employee', render: () => V3Login({ activeTab: 'employee', filled: true }) },
  { id: 'login-validation', role: 'shared', group: 'Auth', label: 'Login · Validation', render: () => V3Login({ showValidation: true, filled: true }) },
  { id: 'login-keyboard', role: 'shared', group: 'Auth', label: 'Login · Keyboard', render: V3AuthKeyboard },
  { id: 'register-admin', role: 'shared', group: 'Auth', label: 'Register · Administrator', render: () => V3Register({}) },
  { id: 'register-employee-hint', role: 'shared', group: 'Auth', label: 'Register · Employee tab (no self-signup)', render: () => V3Register({ employeeTab: true }) },
  { id: 'register-mismatch', role: 'shared', group: 'Auth', label: 'Register · Password mismatch', render: () => V3Register({ mismatch: true }) },
  { id: 'forgot-password', role: 'shared', group: 'Auth', label: 'Forgot password', render: () => V3ForgotPassword({}) },
  { id: 'forgot-password-sent', role: 'shared', group: 'Auth', label: 'Forgot password · Sent', render: () => V3ForgotPassword({ sent: true }) },
  { id: 'reset-password', role: 'shared', group: 'Auth', label: 'Reset password', render: V3ResetPassword },
  { id: 'onboarding', role: 'shared', group: 'Auth', label: 'Workspace onboarding', render: V3Onboarding },

  // Administrator
  { id: 'admin-dashboard', role: 'admin', group: 'Home', label: 'Dashboard (hybrid A+B)', render: V3AdminDashboard },
  { id: 'admin-attendance', role: 'admin', group: 'Attendance', label: 'Attendance · default', render: () => V3AdminAttendance({}) },
  { id: 'admin-attendance-saving', role: 'admin', group: 'Attendance', label: 'Attendance · saving', render: () => V3AdminAttendance({ saveState: 'saving' }) },
  { id: 'admin-attendance-error', role: 'admin', group: 'Attendance', label: 'Attendance · save error', render: () => V3AdminAttendance({ saveState: 'error' }) },
  { id: 'admin-attendance-types', role: 'admin', group: 'Attendance', label: 'Attendance types', render: V3AdminAttendanceTypes },
  { id: 'admin-salary', role: 'admin', group: 'Salary', label: 'Salary list', render: () => V3AdminSalary({}) },
  { id: 'admin-salary-detail', role: 'admin', group: 'Salary', label: 'Salary detail', render: () => V3AdminSalary({ detail: true }) },
  { id: 'admin-reports', role: 'admin', group: 'Reports', label: 'Reports', render: () => V3AdminReports({}) },
  { id: 'admin-reports-loading', role: 'admin', group: 'Reports', label: 'Reports · export loading', render: () => V3AdminReports({ rowState: 'loading' }) },
  { id: 'admin-reports-error', role: 'admin', group: 'Reports', label: 'Reports · export error', render: () => V3AdminReports({ rowState: 'error' }) },
  { id: 'admin-employees', role: 'admin', group: 'Employees', label: 'Employees list', render: () => V3AdminEmployees({}) },
  { id: 'admin-employee-detail', role: 'admin', group: 'Employees', label: 'Employee detail', render: () => V3AdminEmployees({ mode: 'detail' }) },
  { id: 'admin-employee-edit', role: 'admin', group: 'Employees', label: 'Employee edit', render: () => V3AdminEmployees({ mode: 'edit' }) },
  { id: 'admin-employee-past', role: 'admin', group: 'Employees', label: 'Past / leave', render: () => V3AdminEmployees({ mode: 'past' }) },
  { id: 'admin-more', role: 'admin', group: 'Navigation', label: 'More menu', render: V3AdminMore },
  { id: 'admin-settings', role: 'admin', group: 'Settings', label: 'Settings (native installed)', render: () => V3AdminSettings({ nativeInstalled: true }) },
  { id: 'admin-settings-web', role: 'admin', group: 'Settings', label: 'Settings (web download link)', render: () => V3AdminSettings({ nativeInstalled: false }) },
  { id: 'admin-appearance', role: 'admin', group: 'Settings', label: 'Appearance', render: V3AdminAppearance },
  { id: 'admin-profile', role: 'admin', group: 'Settings', label: 'Profile', render: V3AdminProfile },

  // Employee
  { id: 'employee-dashboard', role: 'employee', group: 'Home', label: 'Employee dashboard', render: V3EmployeeDashboard },
  { id: 'employee-attendance', role: 'employee', group: 'Attendance', label: 'My attendance', render: V3EmployeeAttendance },
  { id: 'employee-salary', role: 'employee', group: 'Salary', label: 'My salary', render: V3EmployeeSalary },
  { id: 'employee-requests', role: 'employee', group: 'Requests', label: 'My requests', render: V3EmployeeRequests },
  { id: 'employee-more', role: 'employee', group: 'Settings', label: 'More / settings', render: V3EmployeeMore },

  // Platform
  { id: 'platform-dashboard', role: 'platform', group: 'Overview', label: 'Platform dashboard', render: V3PlatformDashboard },
  { id: 'platform-companies', role: 'platform', group: 'Companies', label: 'Companies list', render: () => V3PlatformCompanies({}) },
  { id: 'platform-company-detail', role: 'platform', group: 'Companies', label: 'Company detail', render: () => V3PlatformCompanies({ detail: true }) },
  { id: 'platform-users', role: 'platform', group: 'Users', label: 'Users', render: V3PlatformUsers },
  { id: 'platform-more', role: 'platform', group: 'Navigation', label: 'More menu', render: V3PlatformMore },
  { id: 'platform-plans', role: 'platform', group: 'More', label: 'Plans', render: V3PlatformPlans },
  { id: 'platform-permissions', role: 'platform', group: 'More', label: 'Permissions', render: V3PlatformPermissions },
  { id: 'platform-audit', role: 'platform', group: 'More', label: 'Audit logs', render: V3PlatformAudit },

  // States & dialogs
  { id: 'state-loading', role: 'shared', group: 'States', label: 'Loading skeleton', render: V3StateLoading },
  { id: 'state-empty', role: 'shared', group: 'States', label: 'Empty state', render: V3StateEmpty },
  { id: 'state-error', role: 'shared', group: 'States', label: 'Error state', render: V3StateError },
  { id: 'state-offline', role: 'shared', group: 'States', label: 'Offline banner', render: V3StateOffline },
  { id: 'dialog-sign-out', role: 'shared', group: 'Dialogs', label: 'Sign out dialog', render: V3DialogSignOut },
  { id: 'dialog-app-update', role: 'shared', group: 'Dialogs', label: 'App update dialog', render: V3DialogAppUpdate },
  { id: 'dialog-suspend-company', role: 'platform', group: 'Dialogs', label: 'Suspend company', render: V3DialogSuspendCompany },
  { id: 'sheet-bulk-mark', role: 'admin', group: 'Dialogs', label: 'Bulk mark bottom sheet', render: V3SheetBulkMark },
]

export const ROLE_LABELS: Record<PrototypeRole, string> = {
  admin: 'Company Administrator',
  employee: 'Employee',
  platform: 'Platform Super Admin',
  shared: 'Shared (auth & states)',
}

export function screensForRole(role: PrototypeRole | 'all'): PrototypeScreenEntry[] {
  if (role === 'all') return PROTOTYPE_SCREENS_V3
  if (role === 'shared') return PROTOTYPE_SCREENS_V3.filter(s => s.role === 'shared')
  return PROTOTYPE_SCREENS_V3.filter(s => s.role === role || s.role === 'shared')
}

export function resolvePrototypeScreenV3(id: string | null): ComponentType {
  return PROTOTYPE_SCREENS_V3.find(s => s.id === id)?.render ?? (() => V3Login({}))
}

export const DEFAULT_SCREEN_BY_ROLE: Record<Exclude<PrototypeRole, 'shared'>, PrototypeScreenId> = {
  admin: 'admin-dashboard',
  employee: 'employee-dashboard',
  platform: 'platform-dashboard',
}