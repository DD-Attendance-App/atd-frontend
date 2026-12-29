import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet, apiPatch, apiPost } from '../../../lib/api'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { adminQueryKey, androidUi } from '../../../lib/android-ui'

export type WorkforcePolicy = {
  workforce_management_enabled: boolean
  effective_from: string | null
  shift_scheduling_enabled: boolean
  work_hours_from_checkin_enabled: boolean
  late_early_detection_enabled: boolean
  leave_balance_enabled: boolean
  overtime_workflow_enabled: boolean
  default_late_grace_minutes: number
  default_early_grace_minutes: number
  missing_checkout_policy: string
  overtime_payroll_mode: string
  overtime_hourly_rate: number | null
  overtime_requires_approval: boolean
  auto_deduct_leave_on_approval: boolean
}

export function useWorkforce() {
  const { adminToken, admin } = useAuth()
  const qc = useQueryClient()
  const companyId = admin?.company_id

  const statusQ = useQuery({
    queryKey: adminQueryKey(admin, 'workforce-status'),
    queryFn: () => apiGet<{ policy: WorkforcePolicy }>('/api/admin/workforce/status', adminToken!),
    enabled: !!adminToken && !!companyId,
  })

  const shiftsQ = useQuery({
    queryKey: adminQueryKey(admin, 'workforce-shifts'),
    queryFn: () => apiGet<{ shifts: Array<Record<string, unknown>> }>('/api/admin/workforce/shifts', adminToken!),
    enabled: !!adminToken && !!companyId && !!statusQ.data?.policy.workforce_management_enabled,
  })

  const leaveTypesQ = useQuery({
    queryKey: adminQueryKey(admin, 'leave-types'),
    queryFn: () => apiGet<{ leave_types: Array<Record<string, unknown>> }>('/api/admin/workforce/leave-types', adminToken!),
    enabled: !!adminToken && !!companyId && !!statusQ.data?.policy.workforce_management_enabled,
  })

  const versionsQ = useQuery({
    queryKey: adminQueryKey(admin, 'workforce-policy-versions'),
    queryFn: () => apiGet<{ versions: Array<Record<string, unknown>> }>('/api/admin/workforce/policy-versions', adminToken!),
    enabled: !!adminToken && !!companyId && !!statusQ.data?.policy.workforce_management_enabled,
  })

  const assignmentsQ = useQuery({
    queryKey: adminQueryKey(admin, 'shift-assignments'),
    queryFn: () => apiGet<{ assignments: Array<Record<string, unknown>> }>('/api/admin/workforce/shift-assignments', adminToken!),
    enabled: !!adminToken && !!companyId && !!statusQ.data?.policy.workforce_management_enabled,
  })

  const otQ = useQuery({
    queryKey: adminQueryKey(admin, 'workforce-ot'),
    queryFn: () => apiGet<{ entries: Array<Record<string, unknown>> }>('/api/admin/workforce/overtime?status=pending', adminToken!),
    enabled: !!adminToken && !!companyId && !!statusQ.data?.policy.workforce_management_enabled,
  })

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'workforce-status') })
    if (androidUi()) {
      for (const key of ['workforce-policy-versions', 'salary', 'salary-list', 'dashboard', 'attendance-day']) {
        void qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, key) })
      }
    }
    void qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'workforce-shifts') })
    void qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'leave-types') })
    void qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'shift-assignments') })
    void qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, 'workforce-ot') })
  }

  const enableMaster = useMutation({
    mutationFn: (workforce_management_enabled: boolean) =>
      apiPatch<{ workforce_management_enabled: boolean }>('/api/admin/workforce/master', { workforce_management_enabled }, adminToken!),
    onSuccess: invalidate,
  })

  const savePolicyVersion = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPost('/api/admin/workforce/policy-versions', body, adminToken!),
    onSuccess: invalidate,
  })

  const saveShift = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPost('/api/admin/workforce/shifts', body, adminToken!),
    onSuccess: invalidate,
  })

  const saveLeaveType = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPost('/api/admin/workforce/leave-types', body, adminToken!),
    onSuccess: invalidate,
  })

  const saveAssignment = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiPost('/api/admin/workforce/shift-assignments', body, adminToken!),
    onSuccess: invalidate,
  })

  const applySetup = useMutation({
    mutationFn: () => apiPost('/api/admin/workforce/setup/apply', {
      enable_master: true,
      apply_policy: true,
      apply_shifts: true,
      apply_leave_types: true,
      assign_company_shift: true,
    }, adminToken!),
    onSuccess: invalidate,
  })

  const reviewOt = useMutation({
    mutationFn: (input: { id: string; status: 'approved' | 'rejected' }) =>
      apiPatch(`/api/admin/workforce/overtime/${input.id}`, { status: input.status }, adminToken!),
    onSuccess: invalidate,
  })

  return {
    policy: statusQ.data?.policy,
    policyLoading: statusQ.isLoading,
    shifts: shiftsQ.data?.shifts ?? [],
    leaveTypes: leaveTypesQ.data?.leave_types ?? [],
    versions: versionsQ.data?.versions ?? [],
    assignments: assignmentsQ.data?.assignments ?? [],
    overtimePending: otQ.data?.entries ?? [],
    enableMaster,
    savePolicyVersion,
    saveShift,
    saveLeaveType,
    saveAssignment,
    reviewOt,
    applySetup,
    invalidate,
  }
}
