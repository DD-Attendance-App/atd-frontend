import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, Plus, Trash2, Wallet } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { LoadingState, PageStack, Spinner } from '../../components/ui'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../lib/api'
import { DateField } from '../../components/DateField'
import { formatCurrency, formatDateLong, monthLabel, todayISO } from '../../lib/format'
import { invalidateAfterSalary } from '../../lib/invalidate'
import type { SalaryCalculation } from '../../types'
import { tenantQueryKey } from '../../lib/tenant-query'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { SalaryDetailMobileContent } from '../../mobile/app/admin/SalaryDetailMobileContent'

type Advance = {
  id: string
  employee_id: string
  amount: number
  date: string
  description?: string | null
  deduct_month?: number | null
  deduct_year?: number | null
}

export function SalaryDetailPage() {
  return <NativePageSwitch mobile={SalaryDetailMobileContent} desktop={SalaryDetailPageDesktop} />
}

function SalaryDetailPageDesktop() {
  const { empId = '' } = useParams()
  const [sp] = useSearchParams()
  const [fallbackMonth] = useState(() => new Date().getMonth() + 1)
  const [fallbackYear] = useState(() => new Date().getFullYear())
  const month = Number(sp.get('month')) || fallbackMonth
  const year = Number(sp.get('year')) || fallbackYear
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'salary', empId, month, year),
    queryFn: () => apiGet<{ salary: SalaryCalculation; advances: Advance[] }>(
      `/api/admin/salary/${empId}?month=${month}&year=${year}`,
      adminToken!,
    ),
    enabled: !!adminToken && !!empId,
  })

  const salary = data?.salary
  const allAdvances = data?.advances ?? []
  const monthAdvances = allAdvances.filter(
    a => Number(a.deduct_month) === month && Number(a.deduct_year) === year,
  )

  const [baseSalary, setBaseSalary] = useState('')
  const [extraWork, setExtraWork] = useState('')
  const [otherDed, setOtherDed] = useState('')
  const [paid, setPaid] = useState('')
  const [msg, setMsg] = useState('')
  const [advForm, setAdvForm] = useState({ amount: '', description: '', date: todayISO() })
  const [showAdv, setShowAdv] = useState(false)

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
  const livePayable = Math.max(0, (salary?.grossEarning ?? 0) + extra - (salary?.advanceTotal ?? 0) - ded)
  const liveBalance = Math.max(0, livePayable - paidAmt)

  function refresh() {
    void invalidateAfterSalary(qc)
  }

  const saveMut = useMutation({
    mutationFn: async () => {
      const nextSalary = Number(baseSalary)
      if (!Number.isFinite(nextSalary) || nextSalary < 0) throw new Error('Invalid monthly salary')

      if (salary && nextSalary !== salary.employee.monthly_salary) {
        await apiPatch(`/api/admin/employees/${empId}`, { monthly_salary: nextSalary }, adminToken!)
      }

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

  if (isLoading) return <LoadingState label="Loading salary…" rows={4} />
  if (error || !salary) {
    return <div className="alert alert--danger">{(error as Error)?.message ?? 'Not found'}</div>
  }

  return (
    <PageStack style={{ maxWidth: 720 }}>
      <Link to={`/admin/salary?month=${month}&year=${year}`} className="btn btn--ghost btn--sm" style={{ width: 'fit-content' }}>
        <ChevronLeft size={16} /> Salary list
      </Link>

      <div className="page-head">
        <div>
          <h1>{salary.employee.name}</h1>
          <p>{monthLabel(month, year)} · {salary.employee.emp_code}</p>
        </div>
      </div>

      {msg && (
        <div className={`alert ${/fail|error|Invalid/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>{msg}</div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <span className="badge badge--ok">{salary.presentDays} Present</span>
        {salary.absentDays > 0 && <span className="badge badge--danger">{salary.absentDays} Absent</span>}
        {salary.halfDays > 0 && <span className="badge badge--warn">{salary.halfDays} Half</span>}
        {salary.extraDays > 0 && <span className="badge badge--muted">{salary.extraDays} Extra days</span>}
      </div>

      <div className="panel">
        <div className="panel__head">Breakdown</div>
        <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
          <Row label="Per day (÷26)" value={formatCurrency(salary.perDay)} muted />
          <Row label={`Absent deduction (${salary.absentDays}d)`} value={`−${formatCurrency(salary.absentDeduction)}`} danger />
          <Row label={`Half deduction (${salary.halfDays}d)`} value={`−${formatCurrency(salary.halfdayDeduction)}`} danger />
          <Row label="OT / bonus total" value={`+${formatCurrency(salary.bonusTotal)}`} ok />
          <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
          <Row label="Gross earning" value={formatCurrency(salary.grossEarning)} bold />
          <Row label="Additional work" value={`+${formatCurrency(extra)}`} ok />
          <Row label="Advances (this month)" value={`−${formatCurrency(salary.advanceTotal)}`} muted />
          <Row label="Other deductions" value={`−${formatCurrency(ded)}`} danger />
        </div>
      </div>

      <form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); saveMut.mutate() }}>
        <div className="panel__head">Salary · Additional work · Paid</div>
        <div className="panel__body" style={{ display: 'grid', gap: 12 }}>
          <div className="field">
            <label>Monthly salary (₹)</label>
            <input type="number" min={0} step="1" value={baseSalary} onChange={e => setBaseSalary(e.target.value)} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Base salary on employee profile · per-day auto = salary ÷ 26
            </span>
          </div>
          <div className="field">
            <label>Additional work (₹)</label>
            <input type="number" min={0} step="0.01" value={extraWork} onChange={e => setExtraWork(e.target.value)} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Festival / incentive / extra job add-on for this month
            </span>
          </div>
          <div className="field">
            <label>Other deductions (₹)</label>
            <input type="number" min={0} step="0.01" value={otherDed} onChange={e => setOtherDed(e.target.value)} />
          </div>
          <div className="field">
            <label>Paid amount (₹)</label>
            <input type="number" min={0} step="0.01" value={paid} onChange={e => setPaid(e.target.value)} />
          </div>

          <div className="salary-payable-card">
            <div style={{ fontSize: 11, opacity: 0.7, fontWeight: 700, textTransform: 'uppercase' }}>Net payable</div>
            <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--green-dark)' }}>{formatCurrency(livePayable)}</div>
            {liveBalance > 0 && (
              <div style={{ marginTop: 4, fontWeight: 800, color: 'var(--tint-danger-fg)' }}>
                Balance due {formatCurrency(liveBalance)}
              </div>
            )}
            <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: 10 }}
              onClick={() => setPaid(String(livePayable))}>
              Set full paid
            </button>
          </div>

          <button type="submit" className={`btn btn--primary${saveMut.isPending ? ' is-loading' : ''}`} disabled={saveMut.isPending}>
            {saveMut.isPending && <Spinner size={14} />}
            {saveMut.isPending ? 'Saving…' : 'Save salary'}
          </button>
        </div>
      </form>

      <div className="panel">
        <div className="panel__head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={12} /> Advances · {monthLabel(month, year)}
          </span>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setShowAdv(v => !v)}>
            <Plus size={14} /> {showAdv ? 'Close' : 'Add advance'}
          </button>
        </div>
        <div className="panel__body" style={{ display: 'grid', gap: 12 }}>
          {showAdv && (
            <form
              style={{ display: 'grid', gap: 10 }}
              onSubmit={(e: FormEvent) => {
                e.preventDefault()
                if (!Number(advForm.amount)) {
                  setMsg('Enter advance amount')
                  return
                }
                addAdvMut.mutate()
              }}
            >
              <div className="field">
                <label>Amount (₹)</label>
                <input
                  required
                  type="number"
                  min={1}
                  step="0.01"
                  value={advForm.amount}
                  onChange={e => setAdvForm(f => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <DateField
                label="Date"
                value={advForm.date}
                onChange={iso => setAdvForm(f => ({ ...f, date: iso }))}
                required
              />
              <div className="field">
                <label>Note</label>
                <input
                  placeholder="Optional note"
                  value={advForm.description}
                  onChange={e => setAdvForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn--primary" disabled={addAdvMut.isPending}>
                {addAdvMut.isPending ? 'Adding…' : 'Save advance'}
              </button>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                This advance will deduct from {monthLabel(month, year)} salary.
              </div>
            </form>
          )}

          {monthAdvances.length === 0 && !showAdv && (
            <div className="empty" style={{ padding: 16 }}>
              No advances for this month. Tap <strong>Add advance</strong> to record one.
            </div>
          )}

          {monthAdvances.map(a => (
            <div key={a.id} className="advance-row">
              <div>
                <div style={{ fontWeight: 800 }}>{formatCurrency(Number(a.amount))}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {formatDateLong(a.date)}{a.description ? ` · ${a.description}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                style={{ width: 32, height: 32, padding: 0 }}
                title="Delete advance"
                disabled={delAdvMut.isPending}
                onClick={() => {
                  if (window.confirm('Delete this advance?')) delAdvMut.mutate(a.id)
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </PageStack>
  )
}

function Row({
  label, value, muted, danger, ok, bold,
}: {
  label: string; value: string; muted?: boolean; danger?: boolean; ok?: boolean; bold?: boolean
}) {
  const color = danger ? 'var(--tint-danger-fg)'
    : ok ? 'var(--tint-success-fg)'
      : muted ? 'var(--text-muted)'
        : 'var(--text)'
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }}>
      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ color, fontWeight: bold ? 800 : 700 }}>{value}</span>
    </div>
  )
}
