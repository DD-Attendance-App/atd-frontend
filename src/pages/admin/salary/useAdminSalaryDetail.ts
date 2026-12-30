import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { readAdvanceOperation } from '../../../lib/advance-operation'
import {
  clientUpdateRequiredMessage,
  listRecoverableAdvanceOperations,
  reconcileAdvanceSubmission,
  recoveryDetails,
  startNewAdvanceOperation,
  type RecoverableAdvanceOperation,
} from '../../../lib/advance-workflow'
import { ApiError, apiDelete, apiDownload, apiGet, apiPost } from '../../../lib/api'
import { invalidateAfterSalary } from '../../../lib/invalidate'
import { todayISO } from '../../../lib/format'
import type { SalaryCalculation } from '../../../types'
import { adminQueryKey, androidUi } from '../../../lib/android-ui'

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

  const key = adminQueryKey(admin, 'salary', empId, month, year)
  const scope = JSON.stringify(key)
  const baseline = useRef<{ scope: string; salary: SalaryCalculation; fields: string[] } | null>(null)
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: key,
    queryFn: () => apiGet<{ salary: SalaryCalculation; advances: SalaryAdvance[] }>(
      `/api/admin/salary/${empId}?month=${month}&year=${year}`,
      adminToken!,
    ),
    enabled: !!adminToken && !!empId,
  })

  const operations = useQuery({
    queryKey: adminQueryKey(admin, 'advance-operations', empId),
    queryFn: () => listRecoverableAdvanceOperations(adminToken!, empId),
    enabled: !!adminToken && !!empId,
    retry: false,
  })
  const stored = readAdvanceOperation(admin?.company_id, empId)
  const previousPayments = (operations.data ?? []).filter(operation => {
    const details = recoveryDetails(operation)
    return details.employee_id === empId && details.deduct_month === month && details.deduct_year === year
  })

  useEffect(() => {
    const current = readAdvanceOperation(admin?.company_id, empId)
    setShowAdv(false)
    if (current?.fingerprint) {
      const details = JSON.parse(current.fingerprint)
      if (details.deduct_month === month && details.deduct_year === year) {
        setAdvForm({ amount: String(details.amount), description: details.description ?? '', date: details.date })
        setShowAdv(true)
        return
      }
    }
    setAdvForm({ amount: '', description: '', date: todayISO() })
  }, [scope, empId, month, year, admin?.company_id])

  const salary = data?.salary
  const locked = !!salary?.isFinalized
  const draftBase = Number(baseSalary)
  const previewBase = !locked && salary && baseSalary.trim() !== '' && Number.isFinite(draftBase) && draftBase >= 0
    && Math.abs(draftBase - Number(salary.employee.monthly_salary)) > 0.001
    ? draftBase
    : null
  const previewQ = useQuery({
    queryKey: [...key, 'preview', previewBase],
    queryFn: () => apiGet<{ salary: SalaryCalculation }>(
      `/api/admin/salary/${empId}?month=${month}&year=${year}&monthly_salary=${previewBase}`,
      adminToken!,
    ),
    enabled: !!adminToken && !!empId && previewBase != null,
  })
  const previewSalary = previewBase != null ? previewQ.data?.salary : salary
  const previewStatus: 'loading' | 'failed' | 'stale' | 'verified' = (() => {
    if (locked && salary) return 'verified'
    if (isLoading || !salary) return 'loading'
    if (error) return 'failed'
    if (previewBase == null) return salary.payrollPreviewFingerprint ? 'verified' : 'stale'
    if (previewQ.isError) return 'failed'
    if (previewQ.isFetching || !previewQ.data?.salary) return 'loading'
    if (previewQ.data.salary.employee.monthly_salary !== previewBase) return 'stale'
    return previewQ.data.salary.payrollPreviewFingerprint ? 'verified' : 'stale'
  })()
  const previewReady = previewStatus === 'verified'

  useEffect(() => {
    if (!salary) return
    const original = baseline.current
    const fields = [baseSalary, extraWork, otherDed, paid]
    if (androidUi() && original?.scope === scope && fields.some((value, i) => value !== original.fields[i])) {
      // Keep both the edits and their original write preconditions across a refresh.
      return
    }
    const next = [salary.employee.monthly_salary, salary.additionalWork, salary.otherDeductions, salary.paidAmount]
      .map(value => String(value ?? 0))
    baseline.current = { scope, salary, fields: next }
    setBaseSalary(next[0])
    setExtraWork(next[1])
    setOtherDed(next[2])
    setPaid(next[3])
  }, [scope, salary?.employee.id, salary?.month, salary?.year, salary?.additionalWork, salary?.otherDeductions, salary?.paidAmount, salary?.employee.monthly_salary, salary?.savedAt, salary?.payrollPreviewFingerprint])

  function parseMoney(raw: string, label: string) {
    if (raw.trim() === '') throw new Error(`${label} is required`)
    const value = Number(raw)
    if (!Number.isFinite(value) || value < 0) throw new Error(`Invalid ${label}`)
    return value
  }
  const extra = extraWork.trim() === '' ? 0 : Number(extraWork)
  const ded = otherDed.trim() === '' ? 0 : Number(otherDed)
  const paidAmt = paid.trim() === '' ? 0 : Number(paid)
  const livePayable = previewStatus !== 'verified' || !previewSalary
    ? null
    : locked && salary
      ? salary.payableAmount
      : Math.max(0, previewSalary.grossEarning + extra - (previewSalary.advanceTotal ?? salary?.advanceTotal ?? 0) - ded)
  const liveBalance = livePayable == null
    ? null
    : locked && salary
      ? salary.balanceAmount
      : Math.max(0, livePayable - paidAmt)
  const monthAdvances = (data?.advances ?? []).filter(
    a => Number(a.deduct_month) === month && Number(a.deduct_year) === year,
  )
  const perDayLabel = salary ? `Per day (÷${salary.totalWorkingDays})` : 'Per day'

  function refresh() {
    void invalidateAfterSalary(qc, admin?.company_id)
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
    const original = baseline.current
    const checked = androidUi() && original?.scope === scope ? original.salary : salary
    if (!checked || !salary || locked || error) throw new Error('Refresh payroll before saving.')
    if (!previewReady) throw new Error('Wait for the current salary preview before saving.')
    const fingerprint = previewSalary?.payrollPreviewFingerprint ?? checked.payrollPreviewFingerprint
    if (!fingerprint) throw new Error('A verified payroll calculation is required before saving.')
    return {
      month,
      year,
      extra_work_amount: parseMoney(extraWork, 'extra work'),
      other_deductions: parseMoney(otherDed, 'other deductions'),
      paid_amount: parseMoney(paid, 'paid amount'),
      expected_saved_at: checked?.savedAt ?? null,
      expected_attendance_fingerprint: checked?.attendanceFingerprint ?? null,
      expected_payroll_preview_fingerprint: fingerprint,
      expected_employee_monthly_salary: checked?.employee.monthly_salary ?? null,
      employee_monthly_salary: parseMoney(baseSalary, 'monthly salary'),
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
      parseMoney(baseSalary, 'monthly salary')
      return apiPost(`/api/admin/salary/${empId}`, savePayload(), adminToken!)
    },
    onSuccess: () => {
      if (androidUi()) baseline.current = null
      setMsg('Salary saved')
      refresh()
    },
    onError: (e: Error) => {
      setMsg(payrollConflictMessage(e))
      if (e instanceof ApiError && e.status === 409) void refetch()
    },
  })

  const finalizeMut = useMutation({
    mutationFn: async () => apiPost(`/api/admin/salary/${empId}/finalize`, savePayload(), adminToken!),
    onSuccess: () => {
      if (androidUi()) baseline.current = null
      setMsg('Month finalized')
      refresh()
    },
    onError: (e: Error) => {
      setMsg(payrollConflictMessage(e))
      if (e instanceof ApiError && e.status === 409) void refetch()
    },
  })

  const unfinalizeMut = useMutation({
    mutationFn: (reason: string) => {
      if (!salary?.savedAt) throw new Error('Expected payroll revision is required.')
      return apiPost(`/api/admin/salary/${empId}/unfinalize`, {
        month, year, reason, expected_updated_at: salary.savedAt,
      }, adminToken!)
    },
    onSuccess: async () => {
      setMsg('Month reopened for edits')
      try {
        await refetch()
        refresh()
      } catch {
        setMsg('Month reopened, but the latest payroll could not be reloaded.')
      }
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const addAdvMut = useMutation({
    retry: false,
    mutationFn: async (selected?: RecoverableAdvanceOperation) => {
      if (locked || !salary || !adminToken || !operations.isSuccess) {
        throw new Error('Refresh the pay sheet and previous payments before saving.')
      }
      const details = selected ? recoveryDetails(selected) : {
        employee_id: empId,
        amount: Number(advForm.amount),
        date: advForm.date || todayISO(),
        description: advForm.description || null,
        deduct_month: month,
        deduct_year: year,
      }
      if (details.employee_id !== empId || details.deduct_month !== month || details.deduct_year !== year) {
        throw new Error('The selected payment belongs to another pay sheet.')
      }
      if (!Number.isFinite(details.amount) || details.amount <= 0) throw new Error('Enter advance amount')
      return reconcileAdvanceSubmission({ ...details, adminToken, companyId: admin?.company_id }, selected)
    },
    onSuccess: result => {
      setMsg(result.alreadyRecorded ? 'This advance is already recorded on the pay sheet.' : 'Advance added')
      setAdvForm({ amount: '', description: '', date: todayISO() })
      setShowAdv(false)
      refresh()
    },
    onError: (e: Error) => setMsg(clientUpdateRequiredMessage(e) ?? e.message),
    onSettled: () => { void operations.refetch() },
  })

  const separate = stored?.step === 'separate'
  const outstanding = stored && stored.step !== 'separate'
  const advanceState = addAdvMut.isPending ? 'submitting'
    : outstanding ? 'outcome-unknown'
    : separate ? 'separate'
    : addAdvMut.isSuccess && !showAdv ? 'completed'
    : previousPayments.length || operations.isError ? 'recovery-required'
    : 'new'

  function startNewAdvancePayment() {
    if (addAdvMut.isPending || locked || !operations.isSuccess) return
    if (outstanding && !window.confirm('The previous payment may already be recorded. Start a separate payment?')) return
    startNewAdvanceOperation(admin?.company_id, empId)
    addAdvMut.reset()
    setShowAdv(true)
    setMsg('Separate payment selected. Save only if this is a new advance.')
  }

  const delAdvMut = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/admin/advances/${id}`, adminToken!),
    onSuccess: () => {
      setMsg('Advance removed')
      void operations.refetch()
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
    advanceState,
    previousPayments,
    stored,
    operations,
    startNewAdvancePayment,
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
    previewReady,
    previewStatus,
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
