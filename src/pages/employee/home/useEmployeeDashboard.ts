import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'

export type EmployeeDashboard = {
  today: string
  month: number
  year: number
  employee: { id: string; emp_code: string; name: string; monthly_salary: number }
  todayStatus: string | null
  presentDays: number
  absentDays: number
  halfDays?: number
  monthRecords: Array<{ date: string; status: string }>
  salary: {
    payableAmount: number
    paidAmount: number
    balanceAmount: number
    additionalWork: number
    advanceTotal: number
    grossEarning?: number
  } | null
  advances: Array<{
    id: string
    amount: number
    date: string
    description?: string | null
  }>
}

export function useEmployeeDashboard() {
  const { empToken, employee } = useAuth()

  const query = useQuery({
    queryKey: ['emp-dashboard'],
    queryFn: () => apiGet<EmployeeDashboard>('/api/employee/dashboard', empToken!),
    enabled: !!empToken,
  })

  const attMap = useMemo(() => {
    const map: Record<number, string> = {}
    for (const r of query.data?.monthRecords ?? []) {
      const day = Number(String(r.date).slice(8, 10))
      if (day) map[day] = r.status
    }
    return map
  }, [query.data?.monthRecords])

  return { ...query, attMap, employeeAuth: employee }
}