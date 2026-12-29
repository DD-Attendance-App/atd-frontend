import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Download, Plus, Trash2, Upload } from 'lucide-react'
import { ExpenseDetailAdminSheets } from '../../../pages/admin/expenses/ExpenseDetailAdminSheets'
import { useAdminExpenseDetail } from '../../../pages/admin/expenses/useAdminExpenseDetail'
import { formatCurrency, formatDateLong } from '../../../lib/format'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileDetailSkeleton } from '../shared/mobile-states'
import { Spinner } from '../../../components/ui'

function tripEmployee(trip: NonNullable<ReturnType<typeof useAdminExpenseDetail>['data']>['trip']) {
  const e = trip.employees
  if (!e) return '—'
  const one = Array.isArray(e) ? e[0] : e
  return `${one?.name ?? '—'} (${one?.emp_code ?? ''})`
}

export function ExpenseDetailMobileContent() {
  const x = useAdminExpenseDetail()
  const bulkRef = useRef<HTMLInputElement>(null)
  const trip = x.data?.trip
  useMobileChrome({
    title: trip?.title ?? 'Expense trip',
    subtitle: trip ? `${trip.status} · ${tripEmployee(trip)}` : undefined,
    hideNav: true,
  })

  if (x.isLoading) return <MobileDetailSkeleton />
  if (x.error) return <MobileErrorBlock message={(x.error as Error).message} onRetry={() => void x.refetch()} />
  if (!x.data) return null

  const ok = x.msg && !/fail|error|required/i.test(x.msg)
  const detail = x.data
  const open = detail.trip.status === 'open'

  return (
    <>
      <Link to="/admin/expenses" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 12, minHeight: 36 }}>‹ Expenses</Link>
      {x.msg && <p className={`m3-field-hint${ok ? ' m3-field-hint--ok' : ' m3-field-hint--error'}`} style={{ marginBottom: 8 }}>{x.msg}</p>}
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        {['open', 'settled'].map(st => (
          <button key={st} type="button" className={`m3-btn ${detail.trip.status === st ? 'm3-btn--primary' : 'm3-btn--tonal'}`} style={{ flex: 1, textTransform: 'capitalize' }}
            disabled={x.setStatus.isPending} onClick={() => x.setStatus.mutate(st)}>{st}</button>
        ))}
      </M3Row>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Muted>{formatDateLong(detail.trip.start_date)}{detail.trip.location ? ` · ${detail.trip.location}` : ''}</M3Muted>
        <M3Row justify="space-between" style={{ marginTop: 10 }}>
          <M3Block><M3Small>Given</M3Small><strong>{formatCurrency(detail.totals.given)}</strong></M3Block>
          <M3Block><M3Small>Spent</M3Small><strong>{formatCurrency(detail.totals.spent)}</strong></M3Block>
          <M3Block><M3Small>Balance</M3Small><strong>{formatCurrency(detail.totals.balance)}</strong></M3Block>
        </M3Row>
      </M3Div>
      {open && (
        <M3Row gap={8} style={{ marginBottom: 8 }}>
          <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={() => x.setFundOpen(true)}><Plus size={16} /> Add given</button>
          <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={() => x.setLineOpen(true)}><Plus size={16} /> Add spend</button>
        </M3Row>
      )}
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={() => void x.downloadTemplate()}>
          <Download size={16} /> Template
        </button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} disabled={x.bulkBusy || !open}
          onClick={() => bulkRef.current?.click()}>
          {x.bulkBusy ? <Spinner size={16} /> : <Upload size={16} />} Bulk Excel
        </button>
        <input ref={bulkRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden
          onChange={e => { void x.onBulkFile(e.target.files?.[0] ?? null); e.target.value = '' }} />
      </M3Row>
      <M3Small>Spend lines ({detail.lines.length})</M3Small>
      <M3List style={{ marginBottom: 14 }}>
        {detail.lines.map(l => (
          <M3Row key={l.id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6, marginBottom: 8 }}>
            <M3Row justify="space-between">
              <span style={{ fontWeight: 700 }}>{l.description}</span>
              <strong>{formatCurrency(l.amount)}</strong>
            </M3Row>
            <M3Row justify="space-between">
              <M3Muted>{formatDateLong(l.spend_date)} · {l.category}{l.spend_location ? ` · ${l.spend_location}` : ''}</M3Muted>
              {open && <button type="button" className="m3-icon-btn" aria-label="Delete line" onClick={() => x.delLine(l.id)}><Trash2 size={16} /></button>}
            </M3Row>
            {l.proof_url && (
              <a href={l.proof_url} target="_blank" rel="noreferrer">Slip / screenshot{l.proof_name ? ` · ${l.proof_name}` : ''}</a>
            )}
          </M3Row>
        ))}
        {detail.lines.length === 0 && <M3Div className="m3-empty">No spend entries yet.</M3Div>}
      </M3List>
      <M3Small>Funds given ({detail.funds.length})</M3Small>
      <M3List>
        {detail.funds.map(f => (
          <M3Row key={f.id} justify="space-between" gap={8} style={{ marginBottom: 8, alignItems: 'flex-start' }}>
            <M3Block>
              <div style={{ fontWeight: 600 }}>{formatCurrency(f.amount)}</div>
              <M3Muted>{formatDateLong(f.given_date)} · {f.given_by}{f.payment_method ? ` · ${f.payment_method.toUpperCase()}` : ''}</M3Muted>
              {f.proof_url && (
                <a href={f.proof_url} target="_blank" rel="noreferrer">View payment proof{f.proof_name ? ` · ${f.proof_name}` : ''}</a>
              )}
            </M3Block>
            {open && <button type="button" className="m3-icon-btn" aria-label="Delete fund" onClick={() => x.delFund(f.id)}><Trash2 size={16} /></button>}
          </M3Row>
        ))}
      </M3List>
      <ExpenseDetailAdminSheets x={x} />
    </>
  )
}
