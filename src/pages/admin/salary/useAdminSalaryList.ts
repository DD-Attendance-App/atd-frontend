import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { formatCurrency } from '../../../lib/format'
import { useWarehouse } from '../../../lib/warehouse'
import type { SalaryCalculation, WarehouseRef } from '../../../types'
import { tenantQueryKey } from '../../../lib/tenant-query'

export type SalaryRow = SalaryCalculation & {
  employee: SalaryCalculation['employee'] & {
    warehouse_id?: string | null
    warehouse?: WarehouseRef | null
  }
}

export function useAdminSalaryList() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())

  const query = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'salary-list', month, year, activeWarehouseId),
    queryFn: () => {
      const qs = new URLSearchParams({ month: String(month), year: String(year) })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<{
        summaries: SalaryRow[]
        totals: {
          payable: number
          paid: number
          balance: number
          overpaid: number
          netUnsettled: number
        }
      }>(`/api/admin/salary?${qs}`, adminToken!)
    },
    enabled: !!adminToken,
  })

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
  }

  function statusOf(s: SalaryRow) {
    if (s.paidAmount > 0 && s.balanceAmount <= 0) {
      return { label: 'Paid', cls: 'badge--ok', tone: 'success' as const }
    }
    if (s.paidAmount > 0) {
      return { label: `Bal ${formatCurrency(s.balanceAmount)}`, cls: 'badge--danger', tone: 'warn' as const }
    }
    return { label: 'Unpaid', cls: 'badge--warn', tone: 'warn' as const }
  }

  const paidPct = query.data
    ? query.data.totals.payable > 0
      ? Math.min(100, Math.round((query.data.totals.paid / query.data.totals.payable) * 100))
      : query.data.totals.paid > 0 ? 100 : 0
    : 0

  return {
    month,
    year,
    shift,
    warehouseLabel,
    paidPct,
    statusOf,
    formatCurrency,
    ...query,
  }
}