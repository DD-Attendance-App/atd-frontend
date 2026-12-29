import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet, apiPatch } from '../../../lib/api'
import { invalidateAfterSalary } from '../../../lib/invalidate'
import { adminQueryKey } from '../../../lib/android-ui'

export function usePayrollSettings() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [msg, setMsg] = useState('')
  const [draft, setDraft] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: adminQueryKey(admin, 'payroll-settings'),
    queryFn: () => apiGet<{ salary_working_days: number }>('/api/admin/payroll/settings', adminToken!),
    enabled: !!adminToken,
  })

  const divisor = data?.salary_working_days ?? 26
  const draftValue = draft === '' ? String(divisor) : draft

  const saveMut = useMutation({
    mutationFn: async () => {
      const n = Number(draftValue)
      if (!Number.isFinite(n) || n < 1 || n > 31) throw new Error('Working days must be between 1 and 31')
      return apiPatch<{ salary_working_days: number }>(
        '/api/admin/payroll/settings',
        { salary_working_days: Math.round(n) },
        adminToken!,
      )
    },
    onSuccess: res => {
      setDraft(String(res.salary_working_days))
      setMsg('Payroll divisor saved')
      void invalidateAfterSalary(qc, admin?.company_id)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  return {
    divisor,
    draftValue,
    setDraft,
    isLoading,
    error,
    refetch,
    msg,
    saveMut,
    dirty: draft !== '' && Number(draftValue) !== divisor,
  }
}
