import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '../../../lib/api'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { useWarehouse } from '../../../lib/warehouse'

export type AttendancePolicy = {
  self_attendance_enabled: boolean
  self_attendance_require_approval: boolean
  check_in_enabled: boolean
  auto_mark_weekly_offs: boolean
  auto_mark_holidays: boolean
  attendance_reminder_enabled: boolean
  attendance_reminder_hour: number
  missing_lookback_days: number
  salary_working_days: number
  timezone: string
  holiday_region_code?: string | null
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function useAttendanceAutomation() {
  const { adminToken, admin } = useAuth()
  const { activeWarehouseId } = useWarehouse()
  const qc = useQueryClient()
  const companyId = admin?.company_id

  const policyQ = useQuery({
    queryKey: tenantQueryKey(companyId, 'att-policy'),
    queryFn: () => apiGet<{ policy: AttendancePolicy }>('/api/admin/attendance/policy', adminToken!),
    enabled: !!adminToken && !!companyId,
  })

  const offsQ = useQuery({
    queryKey: tenantQueryKey(companyId, 'weekly-offs'),
    queryFn: () => apiGet<{ weekly_offs: Array<{ weekday: number; warehouse_id: string | null }> }>(
      '/api/admin/attendance/weekly-offs', adminToken!,
    ),
    enabled: !!adminToken && !!companyId,
  })

  const year = new Date().getFullYear()
  const holidaysQ = useQuery({
    queryKey: tenantQueryKey(companyId, 'holidays', year, activeWarehouseId),
    queryFn: () => {
      const qs = new URLSearchParams({ year: String(year) })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<{ holidays: Array<{ id: string; holiday_date: string; name: string; kind: string; is_active: boolean }> }>(
        `/api/admin/attendance/holidays?${qs}`, adminToken!,
      )
    },
    enabled: !!adminToken && !!companyId,
  })

  const missingQ = useQuery({
    queryKey: tenantQueryKey(companyId, 'missing-att', activeWarehouseId),
    queryFn: () => {
      const qs = new URLSearchParams()
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<{ missing: Array<{ employee_id: string; name: string; emp_code: string; date: string; day_kind: string }>; from: string; to: string }>(
        `/api/admin/attendance/missing?${qs}`, adminToken!,
      )
    },
    enabled: !!adminToken && !!companyId,
  })

  const savePolicy = useMutation({
    mutationFn: (patch: Partial<AttendancePolicy>) =>
      apiPatch<{ policy: AttendancePolicy }>('/api/admin/attendance/policy', patch, adminToken!),
    onSuccess: () => qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'att-policy') }),
  })

  const saveOffs = useMutation({
    mutationFn: (weekdays: number[]) =>
      apiPut('/api/admin/attendance/weekly-offs', {
        warehouse_id: null,
        weekdays,
      }, adminToken!),
    onSuccess: () => qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'weekly-offs') }),
  })

  const addHoliday = useMutation({
    mutationFn: (body: {
      holiday_date: string
      name: string
      kind: string
      region_code?: string | null
      warehouse_id?: string | null
    }) => apiPost('/api/admin/attendance/holidays', body, adminToken!),
    onSuccess: () => qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'holidays') }),
  })

  const deleteHoliday = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/admin/attendance/holidays/${id}`, adminToken!),
    onSuccess: () => qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'holidays') }),
  })

  const autoMark = useMutation({
    mutationFn: () => apiPost('/api/admin/attendance/auto-mark', {
      date: new Date().toISOString().slice(0, 10),
      warehouse_id: activeWarehouseId,
    }, adminToken!),
  })

  const runReminders = useMutation({
    mutationFn: () => apiPost<{ missing_count: number; notifications: number }>(
      '/api/admin/attendance/reminders/run', {}, adminToken!,
    ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'missing-att') })
      qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'notifications') })
    },
  })

  const companyOffs = (offsQ.data?.weekly_offs ?? [])
    .filter(o => o.warehouse_id == null)
    .map(o => o.weekday)

  return {
    WEEKDAY_LABELS,
    policy: policyQ.data?.policy,
    policyLoading: policyQ.isLoading,
    companyOffs,
    holidays: holidaysQ.data?.holidays ?? [],
    missing: missingQ.data?.missing ?? [],
    missingRange: missingQ.data ? { from: missingQ.data.from, to: missingQ.data.to } : null,
    savePolicy,
    saveOffs,
    addHoliday,
    deleteHoliday,
    autoMark,
    runReminders,
    refetchMissing: () => missingQ.refetch(),
  }
}
