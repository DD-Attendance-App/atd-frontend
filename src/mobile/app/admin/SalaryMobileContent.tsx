import { Link } from 'react-router-dom'
import { useState } from 'react'
import { androidUi, Card, IconAction, Identity, Notice, Rows, Section } from '../../ui/Android'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { monthLabel } from '../../../lib/format'
import { useAuth } from '../../../auth/AuthContext'
import { apiDownload } from '../../../lib/api'
import { useAdminSalaryList } from '../../../pages/admin/salary/useAdminSalaryList'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Money, M3Muted, M3Row, fmtInr } from '../../components/ui-helpers'
import { MobileEmptyBlock, MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

function chipClass(tone: 'success' | 'warn' | 'info') {
  return tone === 'success' ? 'm3-chip--success' : tone === 'info' ? 'm3-chip--info' : 'm3-chip--warn'
}

export function SalaryMobileContent() {
  const { adminToken } = useAuth()
  const s = useAdminSalaryList()
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  useMobileChrome({ title: 'Salary', subtitle: s.warehouseLabel })

  if (s.scopeLoading) return <MobileListSkeleton />
  if (s.error && (!androidUi() || !s.data)) return <MobileErrorBlock message={(s.error as Error).message} onRetry={() => void s.refetch()} />

  const totals = s.scopeReady ? s.data?.totals : undefined
  const rows = s.scopeReady ? (s.data?.summaries ?? []) : []

  async function download() {
    if (!adminToken || downloading) return
    setDownloading(true)
    setDownloadError('')
    try {
      await apiDownload(`/api/admin/payslips/bulk.zip?month=${s.month}&year=${s.year}`, adminToken, `payslips_${s.year}-${s.month}.zip`)
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed')
    } finally {
      setDownloading(false)
    }
  }

  if (androidUi()) {
    return (
      <div className="at-page">
        <div className="at-toolbar">
          <IconAction icon={ChevronLeft} label="Previous month" onClick={() => s.shift(-1)} />
          <strong className="at-copy">{monthLabel(s.month, s.year)}</strong>
          <IconAction icon={ChevronRight} label="Next month" onClick={() => s.shift(1)} />
          {adminToken && <IconAction icon={Download} tone="soft" disabled={downloading} label="Download payslip ZIP" onClick={download} />}
        </div>
        {downloading && <p role="status" className="at-caption">Preparing payslips...</p>}
        {downloadError && <Notice message={downloadError} retry={download} />}
        {s.error && <Notice message="Could not refresh payroll" retry={() => void s.refetch()} />}
        {totals && <Card className="at-pay">
          <div className="at-line">
            <span className="at-caption">Outstanding balance</span>
            <span className="at-badge">{s.paidPct}% paid</span>
          </div>
          <strong className="at-money">{fmtInr(totals.balance)}</strong>
          <div className="at-progress" role="progressbar" aria-label="Paid" aria-valuenow={s.paidPct}>
            <span style={{ width: `${s.paidPct}%` }} />
          </div>
          <div className="at-grid">
            <span className="at-copy"><small>Payable</small><strong>{fmtInr(totals.payable)}</strong></span>
            <span className="at-copy"><small>Paid</small><strong>{fmtInr(totals.paid)}</strong></span>
          </div>
          {totals.overpaid > 0.005 && <span className="at-caption">{fmtInr(totals.overpaid)} in overpayment credits</span>}
        </Card>}
        <Section title="Employee payroll" aside={<span className="at-caption">{rows.length} employees</span>}>
          <Card className="at-list">
            <Rows key={`${s.year}-${s.month}`} items={rows} render={row => {
              const status = s.statusOf(row)
              return (
                <Link key={row.employee.id} className="at-row at-payment"
                  to={`/admin/salary/${row.employee.id}?month=${s.month}&year=${s.year}`}>
                  <Identity name={row.employee.name} detail={`${row.employee.emp_code} · ${row.presentDays} present · ${row.absentDays} absent`} />
                  <span className="at-amount">
                    <strong>{fmtInr(row.payableAmount)}</strong>
                    <small className={status.tone === 'success' ? 'at-paid' : 'at-due'}>
                      {row.balanceAmount < 0 ? `Credit ${fmtInr(-row.balanceAmount)}` : status.label.replace('Bal ', 'Due ')}
                    </small>
                  </span>
                </Link>
              )
            }} />
            {!rows.length && <MobileEmptyBlock title="No payroll rows" body="Add employees or mark attendance to get started." />}
          </Card>
        </Section>
      </div>
    )
  }

  return (
    <>
      {adminToken && (
        <button
          type="button"
          className="m3-btn m3-btn--tonal m3-payslip-btn"
          style={{ width: '100%' }}
          onClick={() => void apiDownload(`/api/admin/payslips/bulk.zip?month=${s.month}&year=${s.year}`, adminToken, `payslips_${s.year}-${s.month}.zip`)}
        >
          <Download size={18} /> Download payslip ZIP
        </button>
      )}
      <M3Row justify="center" gap={12} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-icon-btn" aria-label="Previous month" onClick={() => s.shift(-1)}><ChevronLeft size={22} /></button>
        <span style={{ fontWeight: 800, minWidth: 120, textAlign: 'center' }}>{monthLabel(s.month, s.year)}</span>
        <button type="button" className="m3-icon-btn" aria-label="Next month" onClick={() => s.shift(1)}><ChevronRight size={22} /></button>
      </M3Row>

      {totals && (
        <M3Div className="m3-surface-card m3-salary-hero">
          <M3Row justify="space-between" style={{ marginBottom: 4 }}>
            <M3Muted>Outstanding balance</M3Muted>
            <span className="m3-chip m3-chip--muted">{s.paidPct}% paid</span>
          </M3Row>
          <M3Money>{fmtInr(totals.balance)}</M3Money>
          <M3Div className="m3-progress" style={{ margin: '12px 0' }}><span style={{ width: `${s.paidPct}%` }} /></M3Div>
          <M3Row justify="space-between" style={{ fontSize: 'var(--m3-caption)' }}>
            <span>Payable <strong>{fmtInr(totals.payable)}</strong></span>
            <span>Paid <strong style={{ color: 'var(--m3-success)' }}>{fmtInr(totals.paid)}</strong></span>
          </M3Row>
          {totals.overpaid > 0.005 && (
            <M3Muted style={{ marginTop: 10, lineHeight: 1.45, display: 'block' }}>
              {fmtInr(totals.overpaid)} overpayment credit on some rows — outstanding is per-employee.
            </M3Muted>
          )}
        </M3Div>
      )}

      <M3List>
        {rows.map(row => {
          const st = s.statusOf(row)
          const pct = row.payableAmount > 0
            ? Math.min(100, Math.round((row.paidAmount / row.payableAmount) * 100))
            : row.paidAmount > 0 ? 100 : 0
          return (
            <Link
              key={row.employee.id}
              to={`/admin/salary/${row.employee.id}?month=${s.month}&year=${s.year}`}
              className="m3-list-row m3-list-row--tap m3-salary-row-link"
              style={{ flexDirection: 'column', alignItems: 'stretch', textDecoration: 'none', color: 'inherit', marginBottom: 8, borderRadius: 'var(--m3-radius-sm)' }}
            >
              <M3Row justify="space-between" gap={8}>
                <M3Block style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.employee.name}</div>
                  <M3Muted>{row.employee.emp_code} · P {row.presentDays} · A {row.absentDays}</M3Muted>
                </M3Block>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtInr(row.payableAmount)}</strong>
              </M3Row>
              <M3Row justify="space-between" style={{ marginTop: 10, alignItems: 'center' }}>
                <span className={`m3-chip ${chipClass(st.tone)}`}>{st.label}</span>
                <M3Div className="m3-progress" style={{ flex: 1, maxWidth: 140, marginLeft: 12 }}><span style={{ width: `${pct}%` }} /></M3Div>
              </M3Row>
            </Link>
          )
        })}
        {rows.length === 0 && (
          <MobileEmptyBlock
            title="No salary rows this month"
            body="Add employees or mark attendance, then open a employee to compute pay."
          />
        )}
      </M3List>
    </>
  )
}
