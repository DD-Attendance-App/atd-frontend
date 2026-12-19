import { CalendarDays, ClipboardList, Home, IndianRupee, Wallet } from 'lucide-react'
import type { AppNavItem } from '../components/MobileShell'

export const EMPLOYEE_TAB_NAV: AppNavItem[] = [
  { id: 'home', label: 'Home', icon: Home, to: '/employee', end: true },
  { id: 'attendance', label: 'Attendance', icon: CalendarDays, to: '/employee/attendance' },
  { id: 'salary', label: 'Salary', icon: IndianRupee, to: '/employee/salary' },
  { id: 'expenses', label: 'Expenses', icon: Wallet, to: '/employee/expenses' },
  { id: 'requests', label: 'Requests', icon: ClipboardList, to: '/employee/requests' },
]