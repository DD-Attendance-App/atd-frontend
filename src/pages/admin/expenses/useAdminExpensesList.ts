import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { useWarehouse } from '../../../lib/warehouse'
import type { Employee } from '../../../types'
import { tenantQueryKey } from '../../../lib/tenant-query'

export type AdminExpenseTrip = {
  id: string
  title: string
  category: string
  location?: string | null
  start_date: string
  end_date?: string | null
  status: string
  employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
  totals: { given: number; spent: number; balance: number }
}

export function tripEmployee(t: AdminExpenseTrip) {
  const e = t.employees
  if (!e) return { name: '—', code: '' }
  const one = Array.isArray(e) ? e[0] : e
  return { name: one?.name ?? '—', code: one?.emp_code ?? '' }
}

export function useAdminExpensesList() {
  const { adminToken, admin } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const [sp] = useSearchParams()
  const empFilter = sp.get('employee_id') ?? ''
  const statusFilter = sp.get('status') ?? ''
  const [search, setSearch] = useState('')

  const queryString = useMemo(() => {
    const p = new URLSearchParams()
    if (empFilter) p.set('employee_id', empFilter)
    if (statusFilter) p.set('status', statusFilter)
    if (activeWarehouseId) p.set('warehouse_id', activeWarehouseId)
    const s = p.toString()
    return s ? `?${s}` : ''
  }, [empFilter, statusFilter, activeWarehouseId])

  const tripsQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'expenses', queryString),
    queryFn: () => apiGet<{ trips: AdminExpenseTrip[] }>(`/api/admin/expenses${queryString}`, adminToken!),
    enabled: !!adminToken,
  })

  const empsQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId),
    queryFn: () => apiGet<{ employees: Employee[] }>(
      `/api/admin/employees${activeWarehouseId ? `?warehouse_id=${activeWarehouseId}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const trips = tripsQ.data?.trips ?? []
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return trips
    return trips.filter(t => {
      const emp = tripEmployee(t)
      return t.title.toLowerCase().includes(q)
        || emp.name.toLowerCase().includes(q)
        || (t.location?.toLowerCase().includes(q) ?? false)
    })
  }, [trips, search])

  return {
  ...tripsQ,
  trips: filtered,
  allTrips: trips,
  search,
  setSearch,
  warehouseLabel,
  empFilter,
  statusFilter,
  employees: empsQ.data?.employees ?? [],
  employeesLoading: empsQ.isLoading,
  adminEmail: admin?.email,
}
}