import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Plus, Trash2, Wallet } from 'lucide-react'
import { LoadingState, PageStack, Spinner } from '../../components/ui'
import { DateField } from '../../components/DateField'
import { formatCurrency, formatDateLong, monthLabel } from '../../lib/format'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { SalaryDetailMobileContent } from '../../mobile/app/admin/SalaryDetailMobileContent'
import { AdvanceRecovery } from './salary/AdvanceRecovery'
import { useAdminSalaryDetail } from './salary/useAdminSalaryDetail'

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
  const d = useAdminSalaryDetail(empId, month, year)
  const {
    salary, isLoading, error, locked, perDayLabel,
    baseSalary, setBaseSalary, extraWork, setExtraWork, otherDed, setOtherDed, paid, setPaid,
    extra, ded, livePayable, liveBalance, previewStatus,
    msg, setMsg, saveMut, finalizeMut, unfinalizeMut, delAdvMut, downloadPayslip,
  } = d
  const {
    monthAdvances, advForm, setAdvForm, showAdv, setShowAdv,
    addAdvMut,
  } = d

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
        <div className={`alert ${/fail|error|Invalid|required|rejected|could not|Wait for|outdated/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>{msg}</div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => void downloadPayslip(!locked)}>
          Download payslip{locked ? '' : ' (draft)'}
        </button>
        {locked && <span className="badge badge--muted">Finalized</span>}
        <span className="badge badge--ok">{salary.presentDays} Present</span>
        {salary.absentDays > 0 && <span className="badge badge--danger">{salary.absentDays} Absent</span>}
        {salary.halfDays > 0 && <span className="badge badge--warn">{salary.halfDays} Half</span>}
        {salary.extraDays > 0 && <span className="badge badge--muted">{salary.extraDays} Extra days</span>}
      </div>

      <div className="panel">
        <div className="panel__head">Breakdown</div>
        <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
          <Row label={perDayLabel} value={formatCurrency(salary.perDay)} muted />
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

      <form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); if (!locked) saveMut.mutate() }}>
        <div className="panel__head">Salary · Additional work · Paid</div>
        <div className="panel__body" style={{ display: 'grid', gap: 12 }}>
          {locked && (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              This month is finalized. Reopen it to edit amounts or advances.
            </p>
          )}
          <div className="field">
            <label>Monthly salary (₹)</label>
            <input type="number" min={0} step="1" value={baseSalary} disabled={locked} onChange={e => setBaseSalary(e.target.value)} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Base salary on employee profile · per-day uses company divisor (÷{salary.totalWorkingDays})
            </span>
          </div>
          <div className="field">
            <label>Additional work (₹)</label>
            <input type="number" min={0} step="0.01" value={extraWork} disabled={locked} onChange={e => setExtraWork(e.target.value)} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Festival / incentive / extra job add-on for this month
            </span>
          </div>
          <div className="field">
            <label>Other deductions (₹)</label>
            <input type="number" min={0} step="0.01" value={otherDed} disabled={locked} onChange={e => setOtherDed(e.target.value)} />
          </div>
          <div className="field">
            <label>Paid amount (₹)</label>
            <input type="number" min={0} step="0.01" value={paid} disabled={locked} onChange={e => setPaid(e.target.value)} />
          </div>

          <div className="salary-payable-card">
            <div style={{ fontSize: 11, opacity: 0.7, fontWeight: 700, textTransform: 'uppercase' }}>Net payable</div>
            <div style={{ fontSize: 30, fontWeight: 800, color: previewStatus === 'failed' ? 'var(--tint-danger-fg)' : 'var(--green-dark)' }}>
              {livePayable == null
                ? (previewStatus === 'loading' ? 'Calculating payable…' : previewStatus === 'failed' ? 'Preview failed' : 'Preview outdated')
                : formatCurrency(livePayable)}
            </div>
            {liveBalance != null && liveBalance > 0 && (
              <div style={{ marginTop: 4, fontWeight: 800, color: 'var(--tint-danger-fg)' }}>
                Balance due {formatCurrency(liveBalance)}
              </div>
            )}
            <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: 10 }}
              disabled={locked || previewStatus !== 'verified' || livePayable == null}
              onClick={() => { if (livePayable != null) setPaid(String(livePayable)) }}>
              Set full paid
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="submit" className={`btn btn--primary${saveMut.isPending ? ' is-loading' : ''}`} disabled={locked || saveMut.isPending}>
              {saveMut.isPending && <Spinner size={14} />}
              {saveMut.isPending ? 'Saving…' : 'Save salary'}
            </button>
            {!locked && (
              <button type="button" className="btn btn--ghost" disabled={finalizeMut.isPending}
                onClick={() => { if (window.confirm('Finalize this month? Attendance and payroll edits will be locked.')) finalizeMut.mutate() }}>
                {finalizeMut.isPending ? 'Finalizing…' : 'Finalize month'}
              </button>
            )}
            {locked && (
              <button type="button" className="btn btn--ghost" disabled={unfinalizeMut.isPending}
                onClick={() => {
                  const reason = window.prompt('Enter a reason to reopen this finalized month')
                  if (reason?.trim()) unfinalizeMut.mutate(reason.trim())
                }}>
                {unfinalizeMut.isPending ? 'Reopening…' : 'Reopen month'}
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="panel">
        <div className="panel__head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={12} /> Advances · {monthLabel(month, year)}
          </span>
          <button type="button" className="btn btn--primary btn--sm" disabled={locked || addAdvMut.isPending} onClick={() => setShowAdv(v => !v)}>
            <Plus size={14} /> {showAdv ? 'Close' : 'Add advance'}
          </button>
        </div>
        <div className="panel__body" style={{ display: 'grid', gap: 12 }}>
          <AdvanceRecovery sheet={d} />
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
              <fieldset disabled={addAdvMut.isPending || d.advanceState === 'outcome-unknown'}
                style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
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
              </fieldset>
              <button type="submit" className="btn btn--primary" disabled={addAdvMut.isPending || !d.operations.isSuccess || locked}>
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
                disabled={locked || delAdvMut.isPending}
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
