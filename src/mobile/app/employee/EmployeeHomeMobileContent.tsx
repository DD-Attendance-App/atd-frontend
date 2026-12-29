import { AttendanceNotifications } from '../shared/AttendanceNotifications'
import { Link } from 'react-router-dom'
import { ClipboardList, Settings, Wallet } from 'lucide-react'
import { formatCurrency, formatDateLong, monthLabel } from '../../../lib/format'
import { SelfAttendanceActions } from '../../../components/employee/SelfAttendanceActions'
import { useEmployeeDashboard } from '../../../pages/employee/home/useEmployeeDashboard'
import { MonthAttendanceCalendar } from '../../components/MonthAttendanceCalendar'
import { M3Block, M3Card, M3Div, M3Muted, M3Row, M3Small, ProgressRing } from '../../components/ui-helpers'
import { MobileDashboardSkeleton, MobileErrorBlock } from '../shared/mobile-states'

const STATUS_STYLE: Record<string, string> = {
  P: 'm3-chip--success', A: 'm3-chip--error', H: 'm3-chip--warn',
}

export function EmployeeHomeMobileContent() {
  const { data, isLoading, error, refetch, attMap, employeeAuth, isFetching } = useEmployeeDashboard()

  if (isLoading && !data) return <MobileDashboardSkeleton />
  if (error && !data) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />

  const emp = data?.employee ?? {
    name: employeeAuth?.name ?? 'Employee',
    emp_code: employeeAuth?.emp_code ?? '',
    monthly_salary: 0,
  }
  const month = data?.month ?? new Date().getMonth() + 1
  const year = data?.year ?? new Date().getFullYear()
  const present = data?.presentDays ?? 0
  const absent = data?.absentDays ?? 0
  const payable = data?.salary?.payableAmount ?? emp.monthly_salary
  const balance = data?.salary?.balanceAmount ?? 0
  const marked = present + absent
  const todayDay = data?.today ? Number(data.today.slice(8, 10)) : 0
  const elapsedDays = todayDay > 0 ? todayDay : marked
  const ringPct = elapsedDays ? Math.min(100, Math.round((present / elapsedDays) * 100)) : 0
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      {isFetching && !isLoading && <M3Muted style={{ marginBottom: 8 }}>Refreshing…</M3Muted>}
      <M3Muted>{formatDateLong(data?.today ?? new Date().toISOString().slice(0, 10))}</M3Muted>
      <h2 className="m3-screen-h1" style={{ marginBottom: 4 }}>{greeting}, {emp.name.split(' ')[0]}</h2>
      <M3Muted style={{ marginBottom: 14 }}>{emp.emp_code} · {monthLabel(month, year)}</M3Muted>

      <SelfAttendanceActions compact todayStatus={data?.todayStatus} />
      <AttendanceNotifications employee />

      <M3Div className="m3-surface-card" style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
        <ProgressRing
          pct={ringPct}
          center={(
            <>
              <div style={{ fontWeight: 900 }}>{present}</div>
              <M3Muted style={{ fontSize: '0.65rem' }}>present</M3Muted>
            </>
          )}
        />
        <M3Block style={{ flex: 1 }}>
          <M3Small>Attendance</M3Small>
          <M3Row gap={6} wrap style={{ marginTop: 6 }}>
            <span className="m3-chip m3-chip--success">P {present}</span>
            <span className="m3-chip m3-chip--error">A {absent}</span>
            {data?.todayStatus && (
              <span className={`m3-chip ${STATUS_STYLE[data.todayStatus] ?? 'm3-chip--muted'}`}>Today {data.todayStatus}</span>
            )}
          </M3Row>
          <M3Muted style={{ marginTop: 6, fontSize: '0.7rem' }}>
            {present} present of {elapsedDays || '—'} days so far · Unmarked days are not absent
          </M3Muted>
          <Link to="/employee/attendance" className="m3-btn m3-btn--primary" style={{ marginTop: 10, textDecoration: 'none' }}>View calendar</Link>
        </M3Block>
      </M3Div>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Small>Salary · {monthLabel(month, year)}</M3Small>
        <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>{formatCurrency(payable)}</div>
        <M3Muted>{balance > 0 ? `Balance ${formatCurrency(balance)}` : 'Settled'}</M3Muted>
        <Link to="/employee/salary" className="m3-btn m3-btn--tonal" style={{ marginTop: 10, textDecoration: 'none' }}>Salary details</Link>
      </M3Div>

      <M3Row gap={8}>
        <Link to="/employee/requests" style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}>
          <M3Card flex={1}><ClipboardList size={20} color="var(--m3-primary)" /><M3Small>Requests</M3Small></M3Card>
        </Link>
        <Link to="/employee/expenses" style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}>
          <M3Card flex={1}><Wallet size={20} color="var(--m3-primary)" /><M3Small>Expenses</M3Small></M3Card>
        </Link>
        <Link to="/employee/settings" style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}>
          <M3Card flex={1}><Settings size={20} color="var(--m3-primary)" /><M3Small>Settings</M3Small></M3Card>
        </Link>
      </M3Row>

      <M3Small style={{ marginTop: 14 }}>This month</M3Small>
      <div style={{ marginTop: 8 }}>
        <MonthAttendanceCalendar
          month={month}
          year={year}
          statusByDay={attMap}
          todayISO={data?.today}
          compact
        />
      </div>
    </>
  )
}