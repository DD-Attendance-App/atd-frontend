import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, ClipboardList, IndianRupee, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { LoadingState } from '../../components/ui'
import { apiGet } from '../../lib/api'
import { formatCurrency, formatDateLong, monthLabel } from '../../lib/format'

type Dash = {
  today: string
  month: number
  year: number
  employee: { id: string; emp_code: string; name: string; monthly_salary: number }
  todayStatus: string | null
  presentDays: number
  absentDays: number
  halfDays?: number
  monthRecords: Array<{ date: string; status: string }>
  salary: {
    payableAmount: number
    paidAmount: number
    balanceAmount: number
    additionalWork: number
    advanceTotal: number
    grossEarning?: number
  } | null
  advances: Array<{
    id: string
    amount: number
    date: string
    description?: string | null
  }>
}

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  P: { bg: '#D1FAE5', color: '#059669' },
  '2P': { bg: '#DBEAFE', color: '#2563EB' },
  A: { bg: '#FEE2E2', color: '#DC2626' },
  H: { bg: '#FEF3C7', color: '#D97706' },
  OT: { bg: '#FFEDD5', color: '#EA580C' },
  '2OT': { bg: '#EDE9FE', color: '#7C3AED' },
  '3OT': { bg: '#EDE9FE', color: '#6D28D9' },
  L: { bg: '#FCE7F3', color: '#DB2777' },
  HD: { bg: '#E5E7EB', color: '#374151' },
  WO: { bg: '#F9FAFB', color: '#6B7280' },
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function initials(name: string) {
  return name.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase() || '?'
}

function fullMonth(month: number) {
  return new Date(2024, month - 1, 1).toLocaleString('en', { month: 'long' })
}

export function EmployeeHomePage() {
  const { empToken, employee } = useAuth()

  const { data, isLoading, error } = useQuery({
    queryKey: ['emp-dashboard'],
    queryFn: () => apiGet<Dash>('/api/employee/dashboard', empToken!),
    enabled: !!empToken,
  })

  const attMap = useMemo(() => {
    const map: Record<number, string> = {}
    for (const r of data?.monthRecords ?? []) {
      const day = Number(String(r.date).slice(8, 10))
      if (day) map[day] = r.status
    }
    return map
  }, [data?.monthRecords])

  if (isLoading) return <LoadingState label="Loading home…" rows={5} />
  if (error) return <div className="alert alert--danger">{(error as Error).message}</div>

  const emp = data?.employee ?? {
    id: employee?.id ?? '',
    name: employee?.name ?? 'Employee',
    emp_code: employee?.emp_code ?? '',
    monthly_salary: 0,
  }
  const month = data?.month ?? new Date().getMonth() + 1
  const year = data?.year ?? new Date().getFullYear()
  const todayStatus = data?.todayStatus
  const statusStyle = todayStatus ? (STATUS_STYLE[todayStatus] ?? { bg: '#E5E7EB', color: '#374151' }) : null
  const payable = data?.salary?.payableAmount ?? emp.monthly_salary
  const balance = data?.salary?.balanceAmount ?? 0
  const salarySub = data?.salary
    ? (balance > 0 ? `Balance: ${formatCurrency(balance)}` : 'Salary received / settled')
    : 'Tap to view breakdown'

  const daysInMonth = new Date(year, month, 0).getDate()
  const firstDay = new Date(year, month - 1, 1).getDay()
  const todayDay = data?.today ? Number(data.today.slice(8, 10)) : 0
  const isCurrentMonth =
    month === new Date().getMonth() + 1 && year === new Date().getFullYear()

  const recentMarked = [...(data?.monthRecords ?? [])]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <div className="emp-home">
      <section className="emp-hero">
        <div className="emp-hero__top">
          <div className="emp-hero__avatar" aria-hidden>{initials(emp.name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="emp-hero__name">{emp.name}</div>
            <div className="emp-hero__code">{emp.emp_code}</div>
          </div>
          {todayStatus && statusStyle ? (
            <span className="emp-hero__status" style={{ background: statusStyle.bg, color: statusStyle.color }}>
              {todayStatus}
            </span>
          ) : (
            <span className="emp-hero__status emp-hero__status--muted">Not marked</span>
          )}
        </div>
        <div className="emp-hero__stats">
          <div className="emp-hero__stat">
            <div className="emp-hero__stat-value" style={{ color: '#34D399' }}>{data?.presentDays ?? 0}</div>
            <div className="emp-hero__stat-label">Present</div>
          </div>
          <div className="emp-hero__stat">
            <div className="emp-hero__stat-value" style={{ color: '#F87171' }}>{data?.absentDays ?? 0}</div>
            <div className="emp-hero__stat-label">Absent</div>
          </div>
          <div className="emp-hero__stat">
            <div className="emp-hero__stat-value" style={{ color: '#FBBF24' }}>{data?.halfDays ?? 0}</div>
            <div className="emp-hero__stat-label">Half</div>
          </div>
          <div className="emp-hero__stat">
            <div className="emp-hero__stat-value" style={{ color: '#FCD34D' }}>{formatCurrency(emp.monthly_salary)}</div>
            <div className="emp-hero__stat-label">Salary</div>
          </div>
        </div>
      </section>

      <Link to="/employee/salary" className="emp-salary-card">
        <div className="emp-salary-card__left">
          <div className="emp-salary-card__icon"><Wallet size={20} /></div>
          <div>
            <div className="emp-salary-card__title">{fullMonth(month)} Salary</div>
            <div className="emp-salary-card__sub">{salarySub}</div>
            <div className="emp-salary-card__bits">
              <span>Gross {formatCurrency(data?.salary?.grossEarning ?? payable)}</span>
              <span>Extra +{formatCurrency(data?.salary?.additionalWork ?? 0)}</span>
              <span>Adv −{formatCurrency(data?.salary?.advanceTotal ?? 0)}</span>
            </div>
          </div>
        </div>
        <div className="emp-salary-card__amount">{formatCurrency(payable)}</div>
      </Link>

      <div className="emp-quick-grid">
        <Link to="/employee/attendance" className="emp-quick">
          <div className="emp-quick__icon" style={{ background: 'var(--tint-info)', color: 'var(--tint-info-fg)' }}>
            <CalendarDays size={20} />
          </div>
          <div>
            <div className="emp-quick__title">My Attendance</div>
            <div className="emp-quick__sub">{monthLabel(month, year)}</div>
          </div>
        </Link>
        <Link to="/employee/requests" className="emp-quick">
          <div className="emp-quick__icon" style={{ background: 'var(--tint-purple)', color: 'var(--tint-purple-fg)' }}>
            <ClipboardList size={20} />
          </div>
          <div>
            <div className="emp-quick__title">Raise Request</div>
            <div className="emp-quick__sub">Correction / Leave</div>
          </div>
        </Link>
        <Link to="/employee/salary" className="emp-quick">
          <div className="emp-quick__icon" style={{ background: 'var(--tint-success)', color: 'var(--tint-success-fg)' }}>
            <IndianRupee size={20} />
          </div>
          <div>
            <div className="emp-quick__title">Salary breakdown</div>
            <div className="emp-quick__sub">Payable · extras · advances</div>
          </div>
        </Link>
      </div>

      <section className="emp-home__bottom">
        <div className="panel emp-mini-cal">
          <div className="panel__head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{fullMonth(month)} calendar</span>
            <Link to="/employee/attendance" style={{ color: 'var(--green-primary)', fontSize: 12, fontWeight: 800, textDecoration: 'none' }}>
              Full view →
            </Link>
          </div>
          <div className="panel__body">
            <div className="emp-mini-cal__weekdays">
              {DAY_LABELS.map((d, i) => (
                <div key={`${d}-${i}`} className={i === 0 || i === 6 ? 'is-weekend' : ''}>{d}</div>
              ))}
            </div>
            <div className="emp-mini-cal__grid">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`e${i}`} className="emp-mini-cal__cell emp-mini-cal__cell--empty" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const status = attMap[day]
                const style = status ? STATUS_STYLE[status] : null
                const isToday = isCurrentMonth && day === todayDay
                return (
                  <div
                    key={day}
                    className={`emp-mini-cal__cell${isToday ? ' is-today' : ''}${status ? ' has-status' : ''}`}
                    style={style ? { background: style.bg, color: style.color } : undefined}
                    title={status ? `${day}: ${status}` : String(day)}
                  >
                    <span>{day}</span>
                    {status && <em>{status}</em>}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="emp-home__side">
          <div className="panel emp-recent">
            <div className="panel__head">Recent marks</div>
            <div className="panel__body emp-recent__body">
              {recentMarked.length === 0 && (
                <div className="empty" style={{ padding: 12 }}>No attendance this month yet</div>
              )}
              {recentMarked.map(r => {
                const st = STATUS_STYLE[r.status]
                return (
                  <div key={r.date} className="emp-recent__row">
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>{formatDateLong(r.date)}</div>
                    </div>
                    <span
                      className="badge"
                      style={st ? { background: st.bg, color: st.color } : undefined}
                    >
                      {r.status}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="panel emp-advances">
            <div className="panel__head">Recent advances</div>
            <div className="panel__body emp-advances__body">
              {(data?.advances?.length ?? 0) === 0 && (
                <div className="empty" style={{ padding: 12 }}>No advances recorded</div>
              )}
              {(data?.advances ?? []).map(adv => (
                <div key={adv.id} className="emp-advance-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{adv.description || 'Advance'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {formatDateLong(adv.date)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--tint-purple-fg)' }}>
                    {formatCurrency(Number(adv.amount))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
