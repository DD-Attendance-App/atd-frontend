import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet } from '../../lib/api'
import { formatCurrency, monthLabel } from '../../lib/format'
import { useWarehouse } from '../../lib/warehouse'
import type { SalaryCalculation, WarehouseRef } from '../../types'
import { tenantQueryKey } from '../../lib/tenant-query'

type SalaryRow = SalaryCalculation & {
  employee: SalaryCalculation['employee'] & {
    warehouse_id?: string | null
    warehouse?: WarehouseRef | null
  }
}

export function SalaryPage() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'salary-list', month, year, activeWarehouseId),
    queryFn: () => {
      const qs = new URLSearchParams({ month: String(month), year: String(year) })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<{
        summaries: SalaryRow[]
        totals: {
          payable: number
          paid: number
          balance: number
          overpaid: number
          netUnsettled: number
        }
      }>(`/api/admin/salary?${qs}`, adminToken!)
    },
    enabled: !!adminToken,
  })

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
  }

  function statusOf(s: SalaryRow) {
    if (s.paidAmount > 0 && s.balanceAmount <= 0) return { label: 'Paid', cls: 'badge--ok' }
    if (s.paidAmount > 0) return { label: `Bal ${formatCurrency(s.balanceAmount)}`, cls: 'badge--danger' }
    return { label: 'Unpaid', cls: 'badge--warn' }
  }

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Salary"
          subtitle={<>{warehouseLabel} · open a row for pay sheet, extras & advances</>}
          actions={
            <div className="page-head__actions salary-month-nav">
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

      {isLoading && <LoadingState label="Calculating salaries…" rows={5} />}
      {error && <Alert variant="danger">{(error as Error).message}</Alert>}

      <div className="panel desktop-only" style={{ overflow: 'auto' }}>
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
    </PageStack>
  )
}
