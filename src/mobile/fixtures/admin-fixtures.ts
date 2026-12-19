/** Consistent admin prototype data — single source for dashboard, attendance, employees. */

export type AttStatus = { code: string; label: string; color: string; semantic: 'success' | 'error' | 'warn' | 'info' | 'muted' }

export const ATTENDANCE_TYPES: AttStatus[] = [
  { code: 'P', label: 'Present', color: '#22c55e', semantic: 'success' },
  { code: 'A', label: 'Absent', color: '#ef4444', semantic: 'error' },
  { code: 'H', label: 'Half day', color: '#f59e0b', semantic: 'warn' },
  { code: 'L', label: 'Leave', color: '#3b82f6', semantic: 'info' },
]

export type EmpAttRow = {
  id: string
  name: string
  code: string
  status: string
  dirty?: boolean
}

export const EMPLOYEES_ATT: EmpAttRow[] = [
  { id: '1', name: 'Farhan', code: 'EMP001', status: 'P' },
  { id: '2', name: 'Santanu Maity', code: 'EMP002', status: 'P' },
  { id: '3', name: 'Nishikant Kumar Rajeshwaran Iyer', code: 'EMP003', status: '' },
  { id: '4', name: 'Shanku', code: 'EMP004', status: 'A' },
  { id: '5', name: 'Rai Sahab', code: 'EMP005', status: 'H', dirty: true },
  { id: '6', name: 'Tushar Kanti Panja', code: 'EMP006', status: 'L' },
]

export function attendanceSummary(rows: EmpAttRow[]) {
  const total = rows.length
  const marked = rows.filter(r => r.status).length
  const present = rows.filter(r => r.status === 'P').length
  const absent = rows.filter(r => r.status === 'A').length
  const notMarked = rows.filter(r => !r.status).length
  const dirty = rows.filter(r => r.dirty).length
  return { total, marked, present, absent, notMarked, dirty, pct: total ? Math.round((marked / total) * 100) : 0 }
}

export const PAYROLL = {
  monthLabel: 'December 2026',
  outstanding: 46153.85,
  payable: 79269.23,
  paid: 34115.32,
  paidPct: 43,
  overpaymentNote: '₹999.94 overpayment credit on some rows — outstanding reflects per-employee balances.',
}

export const SALARY_ROWS = [
  { name: 'Farhan', code: 'EMP001', amt: 22576.92, chip: 'Unpaid', kind: 'warn' as const, pct: 0 },
  { name: 'Santanu Maity', code: 'EMP002', amt: 22576.92, chip: 'Paid', kind: 'success' as const, pct: 100 },
  { name: 'Nishikant Kumar Rajeshwaran Iyer', code: 'EMP003', amt: 8461.54, chip: 'Partial', kind: 'warn' as const, pct: 55 },
  { name: 'Shanku', code: 'EMP004', amt: 25000, chip: 'Overpaid', kind: 'success' as const, pct: 100 },
]

export const EMPLOYEES_ACTIVE = [
  { name: 'Farhan', code: 'EMP001', sal: '₹25,000', pin: true },
  { name: 'Santanu Maity', code: 'EMP002', sal: '₹25,000', pin: true },
  { name: 'Nishikant Kumar Rajeshwaran Iyer', code: 'EMP003', sal: '₹18,500', pin: true },
  { name: 'Shanku', code: 'EMP004', sal: '₹22,000', pin: false },
  { name: 'Rai Sahab', code: 'EMP005', sal: '₹20,000', pin: true },
  { name: 'Tushar Kanti Panja', code: 'EMP006', sal: '₹19,500', pin: true },
]

export const DASHBOARD_META = {
  dateLabel: 'Saturday, 19 December',
  greeting: 'Good morning',
  name: 'Gurjant',
  warehouse: 'Head Office (HQ)',
  activeEmployees: 6,
  pendingRequests: 0,
}