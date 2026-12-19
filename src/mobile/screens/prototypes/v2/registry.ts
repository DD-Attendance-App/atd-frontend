import type { ComponentType } from 'react'
import {
  V2Appearance,
  V2Attendance,
  V2DashboardA,
  V2DashboardB,
  V2Employees,
  V2Login,
  V2Profile,
  V2Register,
  V2Reports,
  V2Salary,
  V2Settings,
} from './screens'

export type PrototypeScreenId =
  | 'login'
  | 'login-empty'
  | 'register'
  | 'dashboard-a'
  | 'dashboard-b'
  | 'attendance'
  | 'salary'
  | 'reports'
  | 'employees'
  | 'settings'
  | 'appearance'
  | 'profile'

export const PROTOTYPE_SCREENS: { id: PrototypeScreenId; label: string; render: ComponentType }[] = [
  { id: 'login', label: 'Login (filled)', render: () => V2Login({ filled: true }) },
  { id: 'login-empty', label: 'Login (empty)', render: () => V2Login({ filled: false }) },
  { id: 'register', label: 'Create account', render: V2Register },
  { id: 'dashboard-a', label: 'Dashboard · Concept A', render: V2DashboardA },
  { id: 'dashboard-b', label: 'Dashboard · Concept B', render: V2DashboardB },
  { id: 'attendance', label: 'Attendance', render: V2Attendance },
  { id: 'salary', label: 'Salary', render: V2Salary },
  { id: 'reports', label: 'Reports', render: V2Reports },
  { id: 'employees', label: 'Employees', render: V2Employees },
  { id: 'settings', label: 'Settings', render: V2Settings },
  { id: 'appearance', label: 'Appearance', render: V2Appearance },
  { id: 'profile', label: 'My profile', render: V2Profile },
]

export function resolvePrototypeScreen(id: string | null): ComponentType {
  return PROTOTYPE_SCREENS.find(s => s.id === id)?.render ?? V2Login
}