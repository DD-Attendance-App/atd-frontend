import type { SalaryCalculation } from '../types'
import { formatCurrency } from './format'

export function perDayLabel(days: number) {
  return `Per day (÷${days})`
}

export type SalaryBreakdownRow = {
  label: string
  value: string
  muted?: boolean
  danger?: boolean
  ok?: boolean
  bold?: boolean
}

export function employeeSalaryBreakdown(s: SalaryCalculation): SalaryBreakdownRow[] {
  return [
    { label: 'Monthly salary', value: formatCurrency(s.employee.monthly_salary) },
    { label: perDayLabel(s.totalWorkingDays), value: formatCurrency(s.perDay), muted: true },
    { label: `Present (${s.presentDays}d)`, value: String(s.presentDays) },
    { label: `Absent (${s.absentDays}d)`, value: `−${formatCurrency(s.absentDeduction)}`, danger: true },
    { label: `Half day (${s.halfDays}d)`, value: `−${formatCurrency(s.halfdayDeduction)}`, danger: true },
    { label: 'OT (attendance)', value: `+${formatCurrency(s.bonusTotal)}`, ok: true },
    { label: 'Gross earning', value: formatCurrency(s.grossEarning), bold: true },
    { label: 'Additional work', value: `+${formatCurrency(s.additionalWork)}`, ok: true },
    { label: 'Advances', value: `−${formatCurrency(s.advanceTotal)}`, muted: true },
    { label: 'Other deductions', value: `−${formatCurrency(s.otherDeductions)}`, danger: true },
  ]
}