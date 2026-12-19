import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import type { AttendanceRecord } from '../../../types'
import { MonthAttendanceCalendar } from '../../components/MonthAttendanceCalendar'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileCalendarSkeleton, MobileErrorBlock } from '../shared/mobile-states'

const PRESENT_LIKE = new Set(['P', '2P', 'OT', '2OT', '3OT'])

function fullMonth(month: number, year: number) {
  return new Date(year, month - 1, 1).toLocaleString('en', { month: 'long', year: 'numeric' })
}

export function EmployeeAttendanceMobileContent() {
  const { empToken, employee } = useAuth()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const todayISO = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['emp-attendance', month, year],
    queryFn: () => apiGet<{ records: AttendanceRecord[] }>(
      `/api/employee/attendance?month=${month}&year=${year}`,
      empToken!,
    ),
    enabled: !!empToken,
  })

  useMobileChrome({
    title: 'My attendance',
    subtitle: employee ? `${employee.name} · ${employee.emp_code}` : undefined,
  })

  function shift(delta: number) {
    const d = new Date(year, month - 1 + delta, 1)
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
  }

  const records = data?.records ?? []
  const attMap = useMemo(() => {
    const map: Record<number, string> = {}
    for (const r of records) {
      const day = Number(String(r.date).slice(8, 10))
      if (day) map[day] = r.status
    }
    return map
  }, [records])

  if (isLoading && !data) return <MobileCalendarSkeleton />
  if (error && !data) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />

  const presentDays = records.filter(r => PRESENT_LIKE.has(r.status)).length
  const absentDays = records.filter(r => r.status === 'A').length

  return (
    <>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-icon-btn" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={22} /></button>
        <span style={{ flex: 1, textAlign: 'center', fontWeight: 800 }}>{fullMonth(month, year)}</span>
        <button type="button" className="m3-icon-btn" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={22} /></button>
      </M3Row>
      <M3Row gap={8} style={{ marginBottom: 12 }} wrap>
        <span className="m3-chip m3-chip--success">Present {presentDays}</span>
        <span className="m3-chip m3-chip--error">Absent {absentDays}</span>
        <span className="m3-chip m3-chip--muted">Unmarked days are not absent</span>
      </M3Row>
      <MonthAttendanceCalendar
        month={month}
        year={year}
        statusByDay={attMap}
        todayISO={todayISO}
        legend={(
          <div className="m3-cal-legend">
            <span className="m3-chip m3-chip--success">P present</span>
            <span className="m3-chip m3-chip--error">A absent</span>
            <span className="m3-chip m3-chip--muted">blank = no record</span>
          </div>
        )}
      />
      <Link to="/employee/requests" className="m3-btn m3-btn--tonal" style={{ marginTop: 16, textDecoration: 'none' }}>Request correction or leave</Link>
      <M3Muted style={{ marginTop: 12 }}>Statuses are set by your site admin.</M3Muted>
    </>
  )
}