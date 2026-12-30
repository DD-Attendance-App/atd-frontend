import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useMemo, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { Spinner } from '../../../components/ui'
import { DateField } from '../../../components/DateField'
import { formatCurrency, formatDateLong, monthLabel } from '../../../lib/format'
import { AdvanceRecovery } from '../../../pages/admin/salary/AdvanceRecovery'
import { useAdminSalaryDetail } from '../../../pages/admin/salary/useAdminSalaryDetail'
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

  const d = useAdminSalaryDetail(empId, month, year)
  const {
    salary, locked, perDayLabel, livePayable, liveBalance, previewStatus, monthAdvances,
    advForm, setAdvForm, showAdv, setShowAdv, addAdvMut, delAdvMut,
    saveMut, finalizeMut, unfinalizeMut, msg, setMsg, downloadPayslip,
    baseSalary, setBaseSalary,
  } = d

  const stickyFooter = useMemo(() => (
    salary && !locked ? (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button type="submit" form="m3-salary-save" className="m3-btn m3-btn--primary" disabled={saveMut.isPending}>
          {saveMut.isPending ? 'Saving…' : 'Save salary'}
        </button>
        <button type="button" className="m3-btn m3-btn--ghost" disabled={finalizeMut.isPending}
          onClick={() => { if (window.confirm('Finalize this month?')) finalizeMut.mutate() }}>
          {finalizeMut.isPending ? 'Finalizing…' : 'Finalize month'}
        </button>
      </div>
    ) : salary && locked ? (
      <button type="button" className="m3-btn m3-btn--ghost" disabled={unfinalizeMut.isPending}
        onClick={() => {
          const reason = window.prompt('Enter a reason to reopen this finalized month')
          if (reason?.trim()) unfinalizeMut.mutate(reason.trim())
        }}>
        {unfinalizeMut.isPending ? 'Reopening…' : 'Reopen month'}
      </button>
    ) : undefined
  ), [salary, locked, saveMut.isPending, finalizeMut.isPending, unfinalizeMut.isPending])

  useMobileChrome({
    title: salary?.employee.name ?? 'Salary',
    subtitle: salary ? `${salary.employee.emp_code} · ${monthLabel(month, year)}` : monthLabel(month, year),
    hideNav: true,
    stickyFooter,
  })

  function shift(delta: number) {
    const dt = new Date(year, month - 1 + delta, 1)
    setSp({ month: String(dt.getMonth() + 1), year: String(dt.getFullYear()) }, { replace: true })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!locked) saveMut.mutate()
  }

  if (d.isLoading) return <MobileDetailSkeleton />
  if (d.error) return <MobileErrorBlock message={(d.error as Error).message} onRetry={() => void d.refetch()} />
  if (!salary) return null

  return (
    <>
      <Link to="/admin/salary" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 8, minHeight: 36 }}>‹ Salary list</Link>
      <M3Row justify="center" gap={12} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={22} /></button>
        <span style={{ fontWeight: 800 }}>{monthLabel(month, year)}</span>
        <button type="button" className="m3-icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={22} /></button>
      </M3Row>
      {msg && <p className={/fail|error|Invalid|required|rejected|could not|Wait for|outdated/i.test(msg) ? 'm3-field-hint' : 'm3-field-hint'} style={{ marginBottom: 8, color: /fail|error|Invalid|required|rejected|could not|Wait for|outdated/i.test(msg) ? 'var(--m3-error)' : undefined }}>{msg}</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <button type="button" className="m3-btn m3-btn--tonal" onClick={() => void downloadPayslip(!locked)}>
          Download payslip{locked ? '' : ' (draft)'}
        </button>
        {locked && <span className="m3-chip m3-chip--muted">Finalized</span>}
      </div>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Muted>Payable · {perDayLabel}</M3Muted>
        <div style={{ fontSize: '1.5rem', fontWeight: 900, color: previewStatus === 'failed' ? 'var(--m3-error)' : 'var(--m3-success)' }}>
          {livePayable == null
            ? (previewStatus === 'loading' ? 'Calculating payable…' : previewStatus === 'failed' ? 'Preview failed' : 'Preview outdated')
            : fmtInr(livePayable)}
        </div>
        <M3Row justify="space-between" style={{ marginTop: 8, fontSize: 'var(--m3-caption)' }}>
          <span>Balance <strong style={{ color: (liveBalance ?? 0) > 0 ? 'var(--m3-error)' : 'var(--m3-success)' }}>{liveBalance == null ? '—' : formatCurrency(liveBalance)}</strong></span>
          <span>P {salary.presentDays} · A {salary.absentDays}</span>
        </M3Row>
      </M3Div>
      <form id="m3-salary-save" onSubmit={onSubmit} className="m3-form-stack">
        <div className="m3-field">
          <label>Monthly salary</label>
          <div className="m3-input-row"><input inputMode="decimal" disabled={locked} value={baseSalary} onChange={e => setBaseSalary(e.target.value)} /></div>
        </div>
        <div className="m3-field">
          <label>Additional work</label>
          <div className="m3-input-row"><input inputMode="decimal" disabled={locked} value={d.extraWork} onChange={e => d.setExtraWork(e.target.value)} /></div>
        </div>
        <div className="m3-field">
          <label>Other deductions</label>
          <div className="m3-input-row"><input inputMode="decimal" disabled={locked} value={d.otherDed} onChange={e => d.setOtherDed(e.target.value)} /></div>
        </div>
        <div className="m3-field">
          <label>Paid amount</label>
          <div className="m3-input-row"><input inputMode="decimal" disabled={locked} value={d.paid} onChange={e => d.setPaid(e.target.value)} /></div>
        </div>
        {saveMut.isPending && <M3Block><Spinner size={18} /></M3Block>}
      </form>

      <M3Row justify="space-between" style={{ marginTop: 16, marginBottom: 8 }}>
        <M3Muted>Advances · {monthLabel(month, year)}</M3Muted>
        <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto', minHeight: 36 }} disabled={locked || addAdvMut.isPending}
          onClick={() => setShowAdv(v => !v)}>
          <Plus size={16} /> {showAdv ? 'Close' : 'Add'}
        </button>
      </M3Row>
      <AdvanceRecovery sheet={d} />
      {showAdv && !locked && (
        <form className="m3-form-stack" style={{ marginBottom: 12 }} onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (!Number(advForm.amount)) { setMsg('Enter advance amount'); return }
          addAdvMut.mutate()
        }}>
          <fieldset disabled={addAdvMut.isPending || d.advanceState === 'outcome-unknown'}
            style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
            <div className="m3-field">
              <label>Amount (₹)</label>
              <div className="m3-input-row"><input inputMode="decimal" required value={advForm.amount} onChange={e => setAdvForm(f => ({ ...f, amount: e.target.value }))} /></div>
            </div>
            <DateField label="Date" value={advForm.date} onChange={iso => setAdvForm(f => ({ ...f, date: iso }))} required />
            <div className="m3-field">
              <label>Note</label>
              <div className="m3-input-row"><input value={advForm.description} onChange={e => setAdvForm(f => ({ ...f, description: e.target.value }))} /></div>
            </div>
          </fieldset>
          <button type="submit" className="m3-btn m3-btn--primary" disabled={addAdvMut.isPending || !d.operations.isSuccess || locked}>
            {addAdvMut.isPending ? 'Adding…' : 'Save advance'}
          </button>
        </form>
      )}
      {monthAdvances.length === 0 && !showAdv && (
        <div className="m3-empty" style={{ padding: 12 }}>No advances this month.</div>
      )}
      {monthAdvances.map(a => (
        <M3Row key={a.id} justify="space-between" gap={8} style={{ marginBottom: 10 }}>
          <M3Block>
            <div style={{ fontWeight: 800 }}>{formatCurrency(Number(a.amount))}</div>
            <M3Muted>{formatDateLong(a.date)}{a.description ? ` · ${a.description}` : ''}</M3Muted>
          </M3Block>
          <button type="button" className="m3-icon-btn" aria-label="Remove advance" disabled={locked || delAdvMut.isPending}
            onClick={() => { if (window.confirm('Delete this advance?')) delAdvMut.mutate(a.id) }}>
            <Trash2 size={18} />
          </button>
        </M3Row>
      ))}
    </>
  )
}
