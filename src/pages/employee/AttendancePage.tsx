import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageStack } from '../../components/ui'
import { apiGet } from '../../lib/api'
import { SelfAttendanceActions } from '../../components/employee/SelfAttendanceActions'
import type { AttendanceRecord } from '../../types'

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  P: { bg: '#D1FAE5', color: '#059669', label: 'P' },
  '2P': { bg: '#DBEAFE', color: '#2563EB', label: '2P' },
  A: { bg: '#FEE2E2', color: '#DC2626', label: 'A' },
  H: { bg: '#FEF3C7', color: '#D97706', label: 'H' },
  OT: { bg: '#FFEDD5', color: '#EA580C', label: 'OT' },
  '2OT': { bg: '#EDE9FE', color: '#7C3AED', label: '2OT' },
  '3OT': { bg: '#EDE9FE', color: '#6D28D9', label: '3OT' },
  L: { bg: '#FCE7F3', color: '#DB2777', label: 'L' },
  HD: { bg: '#F3F4F6', color: '#6B7280', label: 'HD' },
  WO: { bg: '#F9FAFB', color: '#9CA3AF', label: 'WO' },
  LP: { bg: '#FEF3C7', color: '#B45309', label: 'LP' },
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const PRESENT_LIKE = new Set(['P', '2P', 'OT', '2OT', '3OT'])
const EXTRA_LIKE = new Set(['2P', '2OT', '3OT'])

function fullMonth(month: number, year: number) {
  return new Date(year, month - 1, 1).toLocaleString('en', { month: 'long', year: 'numeric' })
}

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { EmployeeAttendanceMobileContent } from '../../mobile/app/employee/EmployeeAttendanceMobileContent'

export function EmployeeAttendancePage() {
  return <NativePageSwitch mobile={EmployeeAttendanceMobileContent} desktop={EmployeeAttendancePageDesktop} />
}

function EmployeeAttendancePageDesktop() {
  const { empToken, employee } = useAuth()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const today = useMemo(() => new Date(), [])

  const { data, isLoading, error } = useQuery({
    queryKey: ['emp-attendance', month, year],
    queryFn: () => apiGet<{ records: AttendanceRecord[] }>(
      `/api/employee/attendance?month=${month}&year=${year}`,
      empToken!,
    ),
    enabled: !!empToken,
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

  const daysInMonth = new Date(year, month, 0).getDate()
  const firstDay = new Date(year, month - 1, 1).getDay()
  const presentDays = records.filter(r => PRESENT_LIKE.has(r.status)).length
  const absentDays = records.filter(r => r.status === 'A').length
  const halfDays = records.filter(r => r.status === 'H').length
  const extraDays = records.filter(r => EXTRA_LIKE.has(r.status)).length

  return (
    <PageStack className="emp-att">
      <section className="emp-att__head">
        <div>
          <div className="emp-att__title">My Attendance</div>
          <div className="emp-att__sub">
            {employee?.name} · {employee?.emp_code}
          </div>
        </div>
        <div className="emp-att__month">
          <button type="button" className="emp-att__nav" onClick={() => shift(-1)} aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <span>{fullMonth(month, year)}</span>
          <button type="button" className="emp-att__nav" onClick={() => shift(1)} aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>
      </section>

      <SelfAttendanceActions />
      {error && <Alert variant="danger">{(error as Error).message}</Alert>}
      {isLoading && <LoadingState label="Loading calendar…" rows={3} />}

      {!isLoading && (
        <>
          <div className="emp-att__stats">
            {[
              { label: 'Present', value: presentDays, color: '#059669' },
              { label: 'Absent', value: absentDays, color: '#DC2626' },
              { label: 'Half Day', value: halfDays, color: '#D97706' },
              { label: 'Extra', value: extraDays, color: '#2563EB' },
            ].map(s => (
              <div key={s.label} className="emp-att__stat">
                <div className="emp-att__stat-value" style={{ color: s.color }}>{s.value}</div>
                <div className="emp-att__stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="emp-att__cal panel">
            <div className="emp-att__weekdays">
              {DAY_LABELS.map((d, i) => (
                <div
                  key={`${d}-${i}`}
                  className={`emp-att__weekday${i === 0 || i === 6 ? ' is-weekend' : ''}`}
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="emp-att__grid">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`pad-${i}`} className="emp-att__cell emp-att__cell--empty" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1
                const status = attMap[day]
                const style = status ? STATUS_STYLE[status] : null
                const isToday =
                  day === today.getDate()
                  && month === today.getMonth() + 1
                  && year === today.getFullYear()
                const dow = new Date(year, month - 1, day).getDay()
                const isWeekend = dow === 0 || dow === 6
                return (
                  <div
                    key={day}
                    className={`emp-att__cell${isToday ? ' is-today' : ''}${isWeekend ? ' is-weekend' : ''}${status ? ' has-status' : ''}`}
                    style={style ? { background: style.bg, borderColor: style.color } : undefined}
                  >
                    <span className="emp-att__day">{day}</span>
                    {status && (
                      <span className="emp-att__mark" style={{ color: style?.color }}>
                        {style?.label ?? status}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="emp-att__legend panel">
            <div className="emp-att__legend-title">Legend</div>
            <div className="emp-att__legend-row">
              {Object.entries(STATUS_STYLE)
                .filter(([k]) => !['HD', 'WO', 'LP'].includes(k))
                .map(([key, val]) => (
                  <span
                    key={key}
                    className="emp-att__legend-chip"
                    style={{ background: val.bg, color: val.color }}
                  >
                    {key}
                  </span>
                ))}
            </div>
          </div>

          <Link to="/employee/requests" className="emp-att__cta">
            <ClipboardList size={16} />
            Request Attendance Correction
          </Link>
        </>
      )}
    </PageStack>
  )
}
