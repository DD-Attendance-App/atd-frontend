import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { Spinner } from '../../../components/ui'
import { apiGet, apiPost } from '../../../lib/api'
import { formatCurrency, monthLabel } from '../../../lib/format'
import { invalidateAfterSalary } from '../../../lib/invalidate'
import type { SalaryCalculation } from '../../../types'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3Muted, M3Row, fmtInr } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileDetailSkeleton } from '../shared/mobile-states'

export function SalaryDetailMobileContent() {
  const { empId = '' } = useParams()
  const [sp, setSp] = useSearchParams()
  const [fallbackMonth] = useState(() => new Date().getMonth() + 1)
  const [fallbackYear] = useState(() => new Date().getFullYear())
  const month = Number(sp.get('month')) || fallbackMonth
  const year = Number(sp.get('year')) || fallbackYear
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'salary', empId, month, year),
    queryFn: () => apiGet<{ salary: SalaryCalculation; advances: unknown[] }>(
      `/api/admin/salary/${empId}?month=${month}&year=${year}`,
      adminToken!,
    ),
    enabled: !!adminToken && !!empId,
  })

  const salary = data?.salary
  const [extraWork, setExtraWork] = useState('')
  const [otherDed, setOtherDed] = useState('')
  const [paid, setPaid] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!salary) return
    setExtraWork(String(salary.additionalWork ?? 0))
    setOtherDed(String(salary.otherDeductions ?? 0))
    setPaid(String(salary.paidAmount ?? 0))
  }, [salary?.employee.id, salary?.month, salary?.year, salary?.additionalWork, salary?.otherDeductions, salary?.paidAmount])

  const extra = Number(extraWork) || 0
  const ded = Number(otherDed) || 0
  const paidAmt = Number(paid) || 0
  const livePayable = Math.max(0, (salary?.grossEarning ?? 0) + extra - (salary?.advanceTotal ?? 0) - ded)
  const liveBalance = Math.max(0, livePayable - paidAmt)

  const saveMut = useMutation({
    mutationFn: async () => {
      return apiPost(`/api/admin/salary/${empId}`, {
        month,
        year,
        extra_work_amount: extra,
        other_deductions: ded,
        paid_amount: paidAmt,
      }, adminToken!)
    },
    onSuccess: () => {
      setMsg('Salary saved')
      void invalidateAfterSalary(qc)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const stickyFooter = useMemo(() => (
    salary ? (
      <button type="submit" form="m3-salary-save" className="m3-btn m3-btn--primary" disabled={saveMut.isPending}>
        {saveMut.isPending ? 'Saving…' : 'Save salary'}
      </button>
    ) : undefined
  ), [salary, saveMut.isPending])

  useMobileChrome({
    title: salary?.employee.name ?? 'Salary',
    subtitle: salary ? `${salary.employee.emp_code} · ${monthLabel(month, year)}` : monthLabel(month, year),
    hideNav: true,
    stickyFooter,
  })

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)
    setSp({ month: String(d.getMonth() + 1), year: String(d.getFullYear()) }, { replace: true })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    saveMut.mutate()
  }

  if (isLoading) return <MobileDetailSkeleton />
  if (error) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />
  if (!salary) return null

  return (
    <>
      <Link to="/admin/salary" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 8, minHeight: 36 }}>‹ Salary list</Link>
      <M3Row justify="center" gap={12} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={22} /></button>
        <span style={{ fontWeight: 800 }}>{monthLabel(month, year)}</span>
        <button type="button" className="m3-icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={22} /></button>
      </M3Row>
      {msg && <p className="m3-field-hint" style={{ marginBottom: 8 }}>{msg}</p>}
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Muted>Payable</M3Muted>
        <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--m3-success)' }}>{fmtInr(livePayable)}</div>
        <M3Row justify="space-between" style={{ marginTop: 8, fontSize: 'var(--m3-caption)' }}>
          <span>Balance <strong style={{ color: liveBalance > 0 ? 'var(--m3-error)' : 'var(--m3-success)' }}>{formatCurrency(liveBalance)}</strong></span>
          <span>P {salary.presentDays} · A {salary.absentDays}</span>
        </M3Row>
      </M3Div>
      <form id="m3-salary-save" onSubmit={onSubmit} className="m3-form-stack">
        <div className="m3-field">
          <label>Additional work</label>
          <div className="m3-input-row"><input inputMode="decimal" value={extraWork} onChange={e => setExtraWork(e.target.value)} /></div>
        </div>
        <div className="m3-field">
          <label>Other deductions</label>
          <div className="m3-input-row"><input inputMode="decimal" value={otherDed} onChange={e => setOtherDed(e.target.value)} /></div>
        </div>
        <div className="m3-field">
          <label>Paid amount</label>
          <div className="m3-input-row"><input inputMode="decimal" value={paid} onChange={e => setPaid(e.target.value)} /></div>
        </div>
        {saveMut.isPending && <M3Block><Spinner size={18} /></M3Block>}
      </form>
    </>
  )
}