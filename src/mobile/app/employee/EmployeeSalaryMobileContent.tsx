import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { apiDownload, apiGet } from '../../../lib/api'
import { employeeQueryKey } from '../../../lib/tenant-query'
import { formatCurrency, monthLabel } from '../../../lib/format'
import { employeeSalaryBreakdown } from '../../../lib/salary-display'
import type { SalaryCalculation } from '../../../types'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileDetailSkeleton } from '../shared/mobile-states'

export function EmployeeSalaryMobileContent() {
  const { empToken, employee } = useAuth()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: employeeQueryKey(employee?.id, 'salary', month, year),
    queryFn: () => apiGet<{ salary: SalaryCalculation }>(
      `/api/employee/salary?month=${month}&year=${year}`,
      empToken!,
    ),
    enabled: !!empToken && !!employee?.id,
  })

  useMobileChrome({ title: 'My salary', subtitle: monthLabel(month, year) })

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
  }

  if (isLoading) return <MobileDetailSkeleton />
  if (error) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />

  const s = data?.salary

  return (
    <>
      <M3Row justify="center" gap={12} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={22} /></button>
        <span style={{ fontWeight: 800 }}>{monthLabel(month, year)}</span>
        <button type="button" className="m3-icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={22} /></button>
      </M3Row>
      {!s ? <div className="m3-empty">No salary record for this month yet.</div> : (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {s.isFinalized && empToken && (
              <button type="button" className="m3-btn m3-btn--tonal" onClick={() => void apiDownload(
                `/api/employee/payslip.pdf?month=${month}&year=${year}`,
                empToken,
                `payslip_${year}-${month}.pdf`,
              )}>
                PDF payslip
              </button>
            )}
            {s.isFinalized && <span className="m3-chip m3-chip--muted">Finalized</span>}
          </div>
          <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
            <M3Small>Net payable</M3Small>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--m3-success)' }}>{formatCurrency(s.payableAmount)}</div>
            <M3Muted>
              Paid {formatCurrency(s.paidAmount)}
              {s.balanceAmount > 0 ? ` · Balance ${formatCurrency(s.balanceAmount)}` : ''}
            </M3Muted>
          </M3Div>
          <M3List>
            {employeeSalaryBreakdown(s).map(row => (
              <M3Row key={row.label} justify="space-between" style={{ marginBottom: 8 }}>
                <M3Muted>{row.label}</M3Muted>
                <M3Block style={{
                  fontWeight: row.bold ? 800 : 700,
                  color: row.danger ? 'var(--m3-error)' : row.ok ? 'var(--m3-success)' : undefined,
                }}>
                  {row.value}
                </M3Block>
              </M3Row>
            ))}
          </M3List>
        </>
      )}
    </>
  )
}