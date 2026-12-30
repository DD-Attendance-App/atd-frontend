import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { formatCurrency, monthLabel } from '../../lib/format'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { SalaryMobileContent } from '../../mobile/app/admin/SalaryMobileContent'
import { useAdminSalaryList } from './salary/useAdminSalaryList'
import { useAuth } from '../../auth/AuthContext'
import { apiDownload } from '../../lib/api'

export function SalaryPage() {
  return <NativePageSwitch mobile={SalaryMobileContent} desktop={SalaryPageDesktop} />
}

function SalaryPageDesktop() {
  const { adminToken } = useAuth()
  const {
    month, year, shift, warehouseLabel, data, scopeLoading, scopeRefreshing, scopeReady, error, statusOf,
  } = useAdminSalaryList()
  const showInitialLoad = scopeLoading

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Salary"
          subtitle={<>{warehouseLabel} · open a row for pay sheet, extras & advances</>}
          actions={
            <div className="page-head__actions salary-month-nav" style={{ flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn--secondary btn--sm" disabled={!adminToken || !scopeReady}
                onClick={() => adminToken && scopeReady && void apiDownload(`/api/admin/payslips/bulk.zip?month=${month}&year=${year}`, adminToken, `payslips_${year}-${month}.zip`)}>
                Bulk payslips (ZIP)
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => shift(-1)} aria-label="Previous month">
                <ChevronLeft size={18} />
              </button>
              <div className="salary-month-nav__label">{monthLabel(month, year)}</div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => shift(1)} aria-label="Next month">
                <ChevronRight size={18} />
              </button>
            </div>
          }
        />
      </PageSticky>

      {data && (
        <>
          <div className="kpi-row kpi-row--salary desktop-only">
            {[
              { label: 'Total Payable', value: formatCurrency(data.totals.payable), color: 'var(--tint-success-fg)' },
              { label: 'Total Paid', value: formatCurrency(data.totals.paid), color: 'var(--tint-info-fg)' },
              { label: 'Outstanding balance', value: formatCurrency(data.totals.balance), color: data.totals.balance > 0 ? 'var(--tint-danger-fg)' : 'var(--tint-success-fg)' },
            ].map(k => (
              <div key={k.label} className="kpi-card">
                <div className="kpi-card__value kpi-card__value--md" style={{ color: k.color }}>{k.value}</div>
                <div className="kpi-card__label">{k.label}</div>
              </div>
            ))}
          </div>
          {data.totals.overpaid > 0.005 && (
            <p className="salary-totals-note desktop-only" role="note">
              Outstanding balance is the sum of each employee&apos;s remaining amount ({formatCurrency(data.totals.balance)}).
              {' '}Total paid exceeds payable on some rows by {formatCurrency(data.totals.overpaid)}, so payable − paid ({formatCurrency(data.totals.netUnsettled)}) differs from outstanding.
            </p>
          )}
          <div className="salary-summary mobile-only">
            {(() => {
              const paidPct = data.totals.payable > 0
                ? Math.min(100, Math.round((data.totals.paid / data.totals.payable) * 100))
                : data.totals.paid > 0 ? 100 : 0
              return (
                <>
                  <div className="salary-summary__top">
                    <span>
                      <div className="salary-summary__due-label">Outstanding balance</div>
                      <div
                        className="salary-summary__due"
                        style={{ color: data.totals.balance > 0 ? 'var(--tint-danger-fg)' : 'var(--tint-success-fg)' }}
                      >
                        {formatCurrency(data.totals.balance)}
                      </div>
                    </span>
                    <span className="badge badge--muted">{paidPct}% paid</span>
                  </div>
                  <div className="salary-summary__progress" aria-hidden>
                    <span style={{ width: `${paidPct}%` }} />
                  </div>
                  <div className="salary-summary__line">
                    <span>Total payable</span>
                    <strong style={{ color: 'var(--tint-success-fg)' }}>{formatCurrency(data.totals.payable)}</strong>
                  </div>
                  <div className="salary-summary__line">
                    <span>Total paid</span>
                    <strong style={{ color: 'var(--tint-info-fg)' }}>{formatCurrency(data.totals.paid)}</strong>
                  </div>
                  {data.totals.overpaid > 0.005 && (
                    <p className="salary-totals-note" role="note">
                      {formatCurrency(data.totals.overpaid)} overpayment credit on some rows — outstanding is what each employee still owes.
                    </p>
                  )}
                </>
              )
            })()}
          </div>
        </>
      )}

      {showInitialLoad && <LoadingState label="Calculating salaries…" rows={5} />}
      {scopeRefreshing && data && (
        <p className="text-muted" style={{ fontSize: '0.8125rem', margin: 0 }} role="status">
          Updating salary figures…
        </p>
      )}
      {error && <Alert variant="danger">{(error as Error).message}</Alert>}

      {!showInitialLoad && (
      <div className="panel desktop-only" style={{ overflow: 'auto' }} aria-busy={scopeRefreshing}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Present</th>
              <th>Absent</th>
              <th>Add. work</th>
              <th>Advance</th>
              <th>Payable</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {(data?.summaries ?? []).map(s => {
              const st = statusOf(s)
              return (
                <tr key={s.employee.id}>
                  <td>
                    <Link to={`/admin/salary/${s.employee.id}?month=${month}&year=${year}`}
                      style={{ fontWeight: 800, color: 'var(--text)', textDecoration: 'none' }}>
                      {s.employee.name}
                    </Link>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {s.employee.emp_code}
                      {s.employee.warehouse?.name ? ` · ${s.employee.warehouse.name}` : ''}
                    </div>
                  </td>
                  <td>{s.presentDays}</td>
                  <td>{s.absentDays}</td>
                  <td>{formatCurrency(s.additionalWork)}</td>
                  <td>{formatCurrency(s.advanceTotal)}</td>
                  <td style={{ fontWeight: 900, color: 'var(--green-primary)' }}>{formatCurrency(s.payableAmount)}</td>
                  <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      )}

      {!showInitialLoad && (
      <div className="mobile-only salary-card-grid">
        {(data?.summaries ?? []).map(s => {
          const st = statusOf(s)
          const rowPct = s.payableAmount > 0
            ? Math.min(100, Math.round((s.paidAmount / s.payableAmount) * 100))
            : s.paidAmount > 0 ? 100 : 0
          return (
            <Link
              key={s.employee.id}
              to={`/admin/salary/${s.employee.id}?month=${month}&year=${year}`}
              className="salary-row-mobile"
            >
              <div className="salary-row-mobile__head">
                <div>
                  <div className="salary-row-mobile__name">{s.employee.name}</div>
                  <div className="salary-row-mobile__meta">
                    {s.employee.emp_code} · P {s.presentDays} · A {s.absentDays}
                  </div>
                </div>
                <div className="salary-row-mobile__amt">{formatCurrency(s.payableAmount)}</div>
              </div>
              <div className="salary-row-mobile__foot">
                <span className={`badge ${st.cls}`}>{st.label}</span>
                <div className="salary-row-mobile__mini-bar" aria-hidden>
                  <span style={{ width: `${rowPct}%` }} />
                </div>
              </div>
            </Link>
          )
        })}
      </div>
      )}
    </PageStack>
  )
}
