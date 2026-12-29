import { Link, useParams, useSearchParams } from 'react-router-dom'
import { IndianRupee, Wallet } from 'lucide-react'
import { androidUi, Card, Identity, RowLink, Section } from '../../ui/Android'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { formatCurrency, formatDateLong } from '../../../lib/format'
import { adminQueryKey } from '../../../lib/android-ui'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileDetailSkeleton } from '../shared/mobile-states'
import { SettingsNavMobile } from '../shared/SettingsNavMobile'

type History = {
  year: number
  employee: {
    id: string
    emp_code: string
    name: string
    phone?: string | null
    monthly_salary: number
    joining_date: string
    warehouse?: { name: string } | null
  }
  joining: { joining_date: string; tenureDays: number | null }
  leavePeriods: Array<{ key: string; label: string; leaveDays: number }>
  advances: Array<{ id: string; amount: number; date: string; description?: string | null }>
  salaries: Array<{ month: number; year: number; payable_amount: number; paid_amount: number }>
}

export function EmployeeDetailMobileContent() {
  const { id = '' } = useParams()
  const [sp] = useSearchParams()
  const year = Number(sp.get('year')) || new Date().getFullYear()
  const { admin, adminToken } = useAuth()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: adminQueryKey(admin, 'emp-history', id, year),
    queryFn: () => apiGet<History>(`/api/admin/employees/${id}/history?year=${year}`, adminToken!),
    enabled: !!adminToken && !!id,
  })

  const emp = data?.employee
  useMobileChrome({
    title: emp?.name ?? 'Employee',
    subtitle: emp ? `${emp.emp_code}${emp.warehouse?.name ? ` · ${emp.warehouse.name}` : ''}` : undefined,
    hideNav: true,
  })

  if (isLoading) return <MobileDetailSkeleton />
  if (error) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />
  if (!data || !emp) return null

  const yearLeave = data.leavePeriods.find(p => p.key === 'year')?.leaveDays ?? 0
  const now = new Date()
  const month = now.getMonth() + 1
  const curYear = now.getFullYear()

  if (androidUi()) {
    return (
      <div className="at-page">
        <Card className="at-pay">
          <Identity name={emp.name} detail={emp.emp_code} />
          <div className="at-line"><span className="at-caption">Monthly salary</span><strong>{formatCurrency(emp.monthly_salary)}</strong></div>
          {emp.phone && <div className="at-line"><span className="at-caption">Phone</span>{emp.phone}</div>}
          <div className="at-line"><span className="at-caption">Joined</span>{formatDateLong(data.joining.joining_date)}</div>
          <div className="at-line"><span className="at-caption">Leave in {year}</span>{yearLeave} days</div>
        </Card>
        <Card className="at-list">
          <RowLink to={`/admin/salary/${emp.id}?month=${month}&year=${curYear}`} icon={IndianRupee}>Salary</RowLink>
          <RowLink to={`/admin/expenses?employee_id=${emp.id}`} icon={Wallet}>Expense trips</RowLink>
        </Card>
        {data.advances.length > 0 && <Section title="Recent advances">
          <Card className="at-list">
            {data.advances.slice(0, 5).map(a => <div className="at-row" key={a.id}>
              <span className="at-copy">{formatDateLong(a.date)}</span><strong>{formatCurrency(a.amount)}</strong>
            </div>)}
          </Card>
        </Section>}
      </div>
    )
  }

  return (
    <>
      <Link to="/admin/employees" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 12, minHeight: 36 }}>‹ Employees</Link>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Muted>Joined {formatDateLong(data.joining.joining_date)} · Leave {yearLeave}d ({year})</M3Muted>
        <M3Row gap={8} style={{ marginTop: 10 }}>
          <M3Block style={{ flex: 1 }}>
            <M3Small>Monthly salary</M3Small>
            <strong>{formatCurrency(emp.monthly_salary)}</strong>
          </M3Block>
          {emp.phone && (
            <M3Block style={{ flex: 1 }}>
              <M3Small>Phone</M3Small>
              <strong>{emp.phone}</strong>
            </M3Block>
          )}
        </M3Row>
      </M3Div>
      <M3List style={{ marginBottom: 12 }}>
        <SettingsNavMobile
          to={`/admin/salary/${emp.id}?month=${month}&year=${curYear}`}
          icon={<IndianRupee size={18} />}
          title="Salary"
          description="Open pay sheet for this month"
        />
        <SettingsNavMobile to={`/admin/expenses?employee_id=${emp.id}`} icon={<Wallet size={18} />} title="Expense trips" description="View trips for this employee" />
      </M3List>
      {data.advances.length > 0 && (
        <>
          <M3Small>Advances</M3Small>
          <M3List>
            {data.advances.slice(0, 5).map(a => (
              <M3Row key={a.id} justify="space-between">
                <span>{formatDateLong(a.date)}</span>
                <strong>{formatCurrency(a.amount)}</strong>
              </M3Row>
            ))}
          </M3List>
        </>
      )}
    </>
  )
}
