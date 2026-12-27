import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthLabel } from '../../../lib/format'
import { useAuth } from '../../../auth/AuthContext'
import { apiDownload } from '../../../lib/api'
import { useAdminSalaryList } from '../../../pages/admin/salary/useAdminSalaryList'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Money, M3Muted, M3Row, fmtInr } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

function chipClass(tone: 'success' | 'warn' | 'info') {
  return tone === 'success' ? 'm3-chip--success' : tone === 'info' ? 'm3-chip--info' : 'm3-chip--warn'
}

export function SalaryMobileContent() {
  const { adminToken } = useAuth()
  const s = useAdminSalaryList()
  useMobileChrome({ title: 'Salary', subtitle: s.warehouseLabel })

  if (s.isLoading) return <MobileListSkeleton />
  if (s.error) return <MobileErrorBlock message={(s.error as Error).message} onRetry={() => void s.refetch()} />

  const totals = s.data?.totals

  return (
    <>
      {adminToken && (
        <button type="button" className="m3-btn m3-btn--tonal" style={{ marginBottom: 8, width: '100%' }}
          onClick={() => void apiDownload(`/api/admin/payslips/bulk.zip?month=${s.month}&year=${s.year}`, adminToken, `payslips_${s.year}-${s.month}.zip`)}>
          Download payslip ZIP
        </button>
      )}
      <M3Row justify="center" gap={12} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-icon-btn" aria-label="Previous month" onClick={() => s.shift(-1)}><ChevronLeft size={22} /></button>
        <span style={{ fontWeight: 800 }}>{monthLabel(s.month, s.year)}</span>
        <button type="button" className="m3-icon-btn" aria-label="Next month" onClick={() => s.shift(1)}><ChevronRight size={22} /></button>
      </M3Row>

      {totals && (
        <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
          <M3Row justify="space-between">
            <M3Muted>Outstanding</M3Muted>
            <span className="m3-chip m3-chip--muted">{s.paidPct}% paid</span>
          </M3Row>
          <M3Money>{fmtInr(totals.balance)}</M3Money>
          <M3Div className="m3-progress" style={{ margin: '10px 0' }}><span style={{ width: `${s.paidPct}%` }} /></M3Div>
          <M3Row justify="space-between" style={{ fontSize: 'var(--m3-caption)' }}>
            <span>Payable <strong>{fmtInr(totals.payable)}</strong></span>
            <span>Paid <strong style={{ color: 'var(--m3-success)' }}>{fmtInr(totals.paid)}</strong></span>
          </M3Row>
          {totals.overpaid > 0.005 && (
            <M3Muted style={{ marginTop: 10, lineHeight: 1.45 }}>
              {fmtInr(totals.overpaid)} overpayment credit on some rows — outstanding reflects per-employee balances.
            </M3Muted>
          )}
        </M3Div>
      )}

      <M3List>
        {(s.data?.summaries ?? []).map(row => {
          const st = s.statusOf(row)
          const pct = row.payableAmount > 0
            ? Math.min(100, Math.round((row.paidAmount / row.payableAmount) * 100))
            : row.paidAmount > 0 ? 100 : 0
          return (
            <Link
              key={row.employee.id}
              to={`/admin/salary/${row.employee.id}?month=${s.month}&year=${s.year}`}
              className="m3-list-row m3-list-row--tap"
              style={{ flexDirection: 'column', alignItems: 'stretch', textDecoration: 'none', color: 'inherit' }}
            >
              <M3Row justify="space-between" gap={8}>
                <M3Block style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.employee.name}</div>
                  <M3Muted>{row.employee.emp_code} · P {row.presentDays} · A {row.absentDays}</M3Muted>
                </M3Block>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtInr(row.payableAmount)}</strong>
              </M3Row>
              <M3Row justify="space-between" style={{ marginTop: 8 }}>
                <span className={`m3-chip ${chipClass(st.tone)}`}>{st.label}</span>
                <M3Div className="m3-progress" style={{ flex: 1, maxWidth: 120, marginLeft: 12 }}><span style={{ width: `${pct}%` }} /></M3Div>
              </M3Row>
            </Link>
          )
        })}
      </M3List>
    </>
  )
}