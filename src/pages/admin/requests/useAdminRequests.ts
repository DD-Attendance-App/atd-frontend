import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet, apiPatch } from '../../../lib/api'
import { invalidateAfterAttendance } from '../../../lib/invalidate'
import { useWarehouse } from '../../../lib/warehouse'
import { tenantQueryKey } from '../../../lib/tenant-query'

export type AdminRequestRow = {
  id: string
  request_type: string
  date_from: string
  date_to?: string | null
  reason?: string
  status: string
  employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
}

export function empLabel(r: AdminRequestRow) {
  const e = r.employees
  if (!e) return { name: 'Employee', code: '' }
  const one = Array.isArray(e) ? e[0] : e
  return { name: one?.name ?? 'Employee', code: one?.emp_code ?? '' }
}

export function useAdminRequests() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [filter, setFilter] = useState('pending')
  const [msg, setMsg] = useState('')

  const query = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'admin-requests', filter, activeWarehouseId),
    queryFn: () => {
      const qs = new URLSearchParams({ status: filter })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<{ requests: AdminRequestRow[] }>(`/api/admin/requests?${qs}`, adminToken!)
    },
    enabled: !!adminToken,
  })

  const reviewMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      apiPatch<{ request: unknown; attendanceSync?: { applied: number; skipped: boolean; error?: string } }>(
        `/api/admin/requests/${id}`,
        { status },
        adminToken!,
      ),
    onSuccess: (res, vars) => {
      void invalidateAfterAttendance(qc)
      const sync = res.attendanceSync
      if (vars.status === 'approved' && sync?.error) {
        setMsg(`Request approved, but attendance sync issue: ${sync.error}`)
      } else if (vars.status === 'approved' && sync && sync.applied === 0 && !sync.skipped) {
        setMsg('Request approved, but no attendance rows were applied')
      } else {
        setMsg(vars.status === 'approved' ? 'Approved' : 'Rejected')
      }
    },
    onError: (e: Error) => setMsg(e.message),
  })

  return {
    ...query,
    filter,
    setFilter,
    msg,
    setMsg,
    warehouseLabel,
    requests: query.data?.requests ?? [],
    reviewMut,
  }
}