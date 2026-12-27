import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiDownload, apiGet } from '../../lib/api'
import { employeeQueryKey } from '../../lib/tenant-query'
import { formatCurrency, monthLabel } from '../../lib/format'
import { perDayLabel } from '../../lib/salary-display'
import type { SalaryCalculation } from '../../types'

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { EmployeeSalaryMobileContent } from '../../mobile/app/employee/EmployeeSalaryMobileContent'

export function EmployeeSalaryPage() {
  return <NativePageSwitch mobile={EmployeeSalaryMobileContent} desktop={EmployeeSalaryPageDesktop} />
}

function EmployeeSalaryPageDesktop() {
  const { empToken, employee } = useAuth()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())

  const { data, isLoading, error } = useQuery({
    queryKey: employeeQueryKey(employee?.id, 'salary', month, year),
    queryFn: () => apiGet<{ salary: SalaryCalculation }>(
      `/api/employee/salary?month=${month}&year=${year}`,
      empToken!,
    ),
    enabled: !!empToken && !!employee?.id,
  })

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
  }

  const s = data?.salary

  return (
    <PageStack className="emp-page">
      <PageSticky>
        <PageHeader
          title="My salary"
          subtitle="Payable · additional work · advances"
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn--secondary btn--sm" disabled={!s?.isFinalized} title={s?.isFinalized ? '' : 'Available after payroll is finalized'}
                onClick={() => empToken && void apiDownload(`/api/employee/payslip.pdf?month=${month}&year=${year}`, empToken, `payslip_${year}-${month}.pdf`)}>
                PDF payslip
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => shift(-1)} aria-label="Prev">
                <ChevronLeft size={18} />
              </button>
              <div style={{ fontWeight: 800, minWidth: 100, textAlign: 'center' }}>{monthLabel(month, year)}</div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => shift(1)} aria-label="Next">
                <ChevronRight size={18} />
              </button>
            </div>
          }
        />
      </PageSticky>

      {isLoading && <LoadingState label="Loading salary…" rows={3} />}
      {error && <Alert variant="danger">{(error as Error).message}</Alert>}

      {s && (
        <>
          {s.isFinalized && (
            <div style={{ marginBottom: 8 }}>
              <span className="badge badge--muted">Finalized month</span>
            </div>
          )}
          <div className="emp-salary-hero">
            <div className="emp-salary-hero__label">Net payable · {monthLabel(month, year)}</div>
            <div className="emp-salary-hero__value">{formatCurrency(s.payableAmount)}</div>
            <div className="emp-salary-hero__meta">
              Paid {formatCurrency(s.paidAmount)} · Balance {formatCurrency(s.balanceAmount)}
            </div>
          </div>

          <div className="panel glass-card">
            <div className="panel__head">Monthly breakdown</div>
            <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
              <Row label="Monthly salary" value={formatCurrency(s.employee.monthly_salary)} />
              <Row label={perDayLabel(s.totalWorkingDays)} value={formatCurrency(s.perDay)} muted />
              <Row label={`Present (${s.presentDays}d)`} value={`${s.presentDays}`} />
              <Row label={`Absent (${s.absentDays}d)`} value={`−${formatCurrency(s.absentDeduction)}`} danger />
              <Row label={`Half day (${s.halfDays}d)`} value={`−${formatCurrency(s.halfdayDeduction)}`} danger />
              <Row label="OT (attendance)" value={`+${formatCurrency(s.bonusTotal)}`} ok />
              <div style={{ height: 1, background: 'var(--border)' }} />
              <Row label="Gross earning" value={formatCurrency(s.grossEarning)} bold />
              <Row label="Additional work" value={`+${formatCurrency(s.additionalWork)}`} ok />
              <Row label="Advances" value={`−${formatCurrency(s.advanceTotal)}`} muted />
              <Row label="Other deductions" value={`−${formatCurrency(s.otherDeductions)}`} danger />
            </div>
          </div>
        </>
      )}

      <LeaveBonusPanel />
    </PageStack>
  )
}

type LeaveBonusRow = {
  id: string
  leave_days: number
  eligible: boolean
  bonus_amount: number
  notes?: string | null
  leave_bonus_rules?: {
    label: string
    period_start: string
    period_end: string
    max_leave_days: number
  } | {
    label: string
    period_start: string
    period_end: string
    max_leave_days: number
  }[]
}

function LeaveBonusPanel() {
  const { empToken } = useAuth()
  const { data, isLoading } = useQuery({
    queryKey: ['emp-leave-bonus'],
    queryFn: () => apiGet<{
      note: string
      bonuses: LeaveBonusRow[]
      activeRules: Array<{ label: string; max_leave_days: number; bonus_amount: number; period_start: string; period_end: string }>
    }>('/api/employee/leave-bonus', empToken!),
    enabled: !!empToken,
  })

  function ruleOf(b: LeaveBonusRow) {
    const r = b.leave_bonus_rules
    if (!r) return null
    return Array.isArray(r) ? r[0] : r
  }

  return (
    <div className="panel glass-card">
      <div className="panel__head">Yearly leave bonus</div>
      <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          {data?.note ?? 'Paid once a year if leaves stay within limit — not part of monthly salary.'}
        </p>
        {isLoading && <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading…</div>}
        {(data?.bonuses ?? []).length === 0 && !isLoading && (
          <div className="empty" style={{ padding: 8 }}>
            No computed bonus yet. When admin runs yearly compute, eligibility shows here.
          </div>
        )}
        {(data?.bonuses ?? []).map(b => {
          const rule = ruleOf(b)
          return (
            <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
              <div>
                <div style={{ fontWeight: 800 }}>{rule?.label ?? 'Leave bonus'}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                  Leaves: {b.leave_days}
                  {rule ? ` / max ${rule.max_leave_days}` : ''}
                  {b.notes ? ` · ${b.notes}` : ''}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className={`badge ${b.eligible ? 'badge--ok' : 'badge--danger'}`}>
                  {b.eligible ? 'Eligible' : 'Not eligible'}
                </span>
                <div style={{ fontWeight: 800, marginTop: 4 }}>{formatCurrency(Number(b.bonus_amount))}</div>
              </div>
            </div>
          )
        })}
        {(data?.activeRules?.length ?? 0) > 0 && (data?.bonuses?.length ?? 0) === 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Active rule: {data!.activeRules[0].label} · ≤{data!.activeRules[0].max_leave_days} leaves → {formatCurrency(Number(data!.activeRules[0].bonus_amount))}
          </div>
        )}
      </div>
    </div>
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
