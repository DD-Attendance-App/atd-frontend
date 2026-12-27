import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { ApiError, apiDelete, apiDownload, apiGet, apiPost } from '../../../lib/api'
import { invalidateAfterSalary } from '../../../lib/invalidate'
import { todayISO } from '../../../lib/format'
import type { SalaryCalculation } from '../../../types'
import { tenantQueryKey } from '../../../lib/tenant-query'

export type SalaryAdvance = {
  id: string
  employee_id: string
  amount: number
  date: string
  description?: string | null
  deduct_month?: number | null
  deduct_year?: number | null
}

type SavePayload = {
  month: number
  year: number
  extra_work_amount: number
  other_deductions: number
  paid_amount: number
  expected_saved_at?: string | null
  expected_attendance_fingerprint?: string | null
  expected_payroll_preview_fingerprint?: string | null
  expected_employee_monthly_salary?: number | null
  employee_monthly_salary?: number
}

export function useAdminSalaryDetail(empId: string, month: number, year: number) {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [extraWork, setExtraWork] = useState('')
  const [otherDed, setOtherDed] = useState('')
  const [paid, setPaid] = useState('')
  const [baseSalary, setBaseSalary] = useState('')
  const [msg, setMsg] = useState('')
  const [advForm, setAdvForm] = useState({ amount: '', description: '', date: todayISO() })
  const [showAdv, setShowAdv] = useState(false)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'salary', empId, month, year),
    queryFn: () => apiGet<{ salary: SalaryCalculation; advances: SalaryAdvance[] }>(
      `/api/admin/salary/${empId}?month=${month}&year=${year}`,
      adminToken!,
    ),
    enabled: !!adminToken && !!empId,
  })

  const salary = data?.salary
  const locked = !!salary?.isFinalized

  useEffect(() => {
    if (!salary) return
    setBaseSalary(String(salary.employee.monthly_salary ?? 0))
    setExtraWork(String(salary.additionalWork ?? 0))
    setOtherDed(String(salary.otherDeductions ?? 0))
    setPaid(String(salary.paidAmount ?? 0))
  }, [salary?.employee.id, salary?.month, salary?.year, salary?.additionalWork, salary?.otherDeductions, salary?.paidAmount, salary?.employee.monthly_salary])

  const extra = Number(extraWork) || 0
  const ded = Number(otherDed) || 0
  const paidAmt = Number(paid) || 0
  const livePayable = locked && salary
    ? salary.payableAmount
    : Math.max(0, (salary?.grossEarning ?? 0) + extra - (salary?.advanceTotal ?? 0) - ded)
  const liveBalance = locked && salary
    ? salary.balanceAmount
    : Math.max(0, livePayable - paidAmt)
  const monthAdvances = (data?.advances ?? []).filter(
    a => Number(a.deduct_month) === month && Number(a.deduct_year) === year,
  )
  const perDayLabel = salary ? `Per day (÷${salary.totalWorkingDays})` : 'Per day'

  function refresh() {
    void invalidateAfterSalary(qc)
  }

  async function downloadPayslip(draft = false) {
    if (!adminToken) return
    const qs = `month=${month}&year=${year}${draft ? '&draft=true' : ''}`
    await apiDownload(
      `/api/admin/payslips/${empId}.pdf?${qs}`,
      adminToken,
      `payslip_${empId}_${year}-${month}.pdf`,
    )
  }

  function savePayload(): SavePayload {
    return {
      month,
      year,
      extra_work_amount: extra,
      other_deductions: ded,
      paid_amount: paidAmt,
      expected_saved_at: salary?.savedAt ?? null,
      expected_attendance_fingerprint: salary?.attendanceFingerprint ?? null,
      expected_payroll_preview_fingerprint: salary?.payrollPreviewFingerprint ?? null,
      expected_employee_monthly_salary: salary?.employee.monthly_salary ?? null,
      employee_monthly_salary: Number(baseSalary) || 0,
    }
  }

  function payrollConflictMessage(e: Error): string {
    if (e instanceof ApiError && e.status === 409) {
      return `${e.message} Refresh this page and try again.`
    }
    return e.message
  }

  const saveMut = useMutation({
    mutationFn: async () => {
      const nextSalary = Number(baseSalary)
      if (!Number.isFinite(nextSalary) || nextSalary < 0) throw new Error('Invalid monthly salary')
      return apiPost(`/api/admin/salary/${empId}`, savePayload(), adminToken!)
    },
    onSuccess: () => {
      setMsg('Salary saved')
      refresh()
    },
    onError: (e: Error) => {
      setMsg(payrollConflictMessage(e))
      if (e instanceof ApiError && e.status === 409) void refetch()
    },
  })

  const finalizeMut = useMutation({
    mutationFn: () => apiPost(`/api/admin/salary/${empId}/finalize`, savePayload(), adminToken!),
    onSuccess: () => {
      setMsg('Month finalized')
      refresh()
    },
    onError: (e: Error) => {
      setMsg(payrollConflictMessage(e))
      if (e instanceof ApiError && e.status === 409) void refetch()
    },
  })

  const unfinalizeMut = useMutation({
    mutationFn: () => apiPost(`/api/admin/salary/${empId}/unfinalize`, { month, year }, adminToken!),
    onSuccess: () => {
      setMsg('Month reopened for edits')
      refresh()
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const addAdvMut = useMutation({
    mutationFn: () => apiPost('/api/admin/advances', {
      employee_id: empId,
      amount: Number(advForm.amount),
      description: advForm.description || null,
      date: advForm.date || todayISO(),
      deduct_month: month,
      deduct_year: year,
    }, adminToken!),
    onSuccess: () => {
      setAdvForm({ amount: '', description: '', date: todayISO() })
      setShowAdv(false)
      setMsg('Advance added')
      refresh()
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const delAdvMut = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/admin/advances/${id}`, adminToken!),
    onSuccess: () => {
      setMsg('Advance removed')
      refresh()
    },
    onError: (e: Error) => setMsg(e.message),
  })

  return {
    salary,
    advances: data?.advances ?? [],
    monthAdvances,
    advForm,
    setAdvForm,
    showAdv,
    setShowAdv,
    addAdvMut,
    isLoading,
    error,
    refetch,
    locked,
    extraWork,
    setExtraWork,
    otherDed,
    setOtherDed,
    paid,
    setPaid,
    baseSalary,
    setBaseSalary,
    extra,
    ded,
    paidAmt,
    livePayable,
    liveBalance,
    perDayLabel,
    msg,
    setMsg,
    saveMut,
    finalizeMut,
    unfinalizeMut,
    delAdvMut,
    adminToken,
    downloadPayslip,
  }
}