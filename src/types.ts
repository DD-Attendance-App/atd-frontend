export type WarehouseRef = {
  id: string
  code: string
  name: string
}

export type Employee = {
  id: string
  emp_code: string
  name: string
  phone?: string | null
  monthly_salary: number
  per_day_rate: number
  joining_date: string
  is_active: boolean
  warehouse_id?: string | null
  warehouse?: WarehouseRef | null
  has_pin?: boolean
}

export type AttendanceSetting = {
  id: string
  code: string
  label: string
  color: string
  text_color: string
  calc_type: string
  fixed_amount: number
  multiplier: number
  sort_order: number
  is_active: boolean
  is_system: boolean
}

export type AttendanceRecord = {
  id: string
  employee_id: string
  date: string
  month: number
  year: number
  status: string
}

export type SalaryCalculation = {
  employee: { id: string; emp_code: string; name: string; monthly_salary: number }
  month: number
  year: number
  perDay: number
  presentDays: number
  absentDays: number
  halfDays: number
  extraDays: number
  typeBreakdown: { code: string; count: number; amount: number }[]
  absentDeduction: number
  halfdayDeduction: number
  bonusTotal: number
  grossEarning: number
  additionalWork: number
  advanceTotal: number
  otherDeductions: number
  payableAmount: number
  paidAmount: number
  balanceAmount: number
}
