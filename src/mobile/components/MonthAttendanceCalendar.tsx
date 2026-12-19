import type { ReactNode } from 'react'

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const

export type MonthAttendanceCalendarProps = {
  month: number
  year: number
  /** day-of-month → attendance status code */
  statusByDay: Record<number, string | undefined>
  /** Highlight this day-of-month when in the same month/year as `todayISO` */
  todayISO?: string
  compact?: boolean
  onPrevMonth?: () => void
  onNextMonth?: () => void
  header?: ReactNode
  legend?: ReactNode
}

function daysInMonth(month: number, year: number) {
  return new Date(year, month, 0).getDate()
}

function firstWeekday(month: number, year: number) {
  return new Date(year, month - 1, 1).getDay()
}

function parseToday(todayISO: string | undefined, month: number, year: number): number | null {
  if (!todayISO || todayISO.length < 10) return null
  const y = Number(todayISO.slice(0, 4))
  const m = Number(todayISO.slice(5, 7))
  const d = Number(todayISO.slice(8, 10))
  if (y === year && m === month && d >= 1) return d
  return null
}

/** Shared 7-column attendance calendar (full + compact dashboard strip). */
export function MonthAttendanceCalendar({
  month,
  year,
  statusByDay,
  todayISO,
  compact = false,
  legend,
}: MonthAttendanceCalendarProps) {
  const dim = daysInMonth(month, year)
  const lead = firstWeekday(month, year)
  const todayDay = parseToday(todayISO, month, year)
  const todayParts = todayISO && todayISO.length >= 10
    ? { y: Number(todayISO.slice(0, 4)), m: Number(todayISO.slice(5, 7)), d: Number(todayISO.slice(8, 10)) }
    : null

  const gridClass = compact ? 'm3-mini-cal' : 'm3-cal-grid'
  const dowClass = compact ? 'm3-mini-cal__dow' : 'm3-cal-dow'

  return (
    <div>
      <div className={gridClass} role="grid" aria-label={`Attendance calendar ${month}/${year}`}>
        {DOW.map((label, i) => (
          <div key={`dow-${i}`} className={dowClass} role="columnheader">{label}</div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <div
            key={`pad-${i}`}
            className={compact ? 'm3-mini-cal__day is-empty' : 'm3-cal-day is-empty'}
            aria-hidden
          />
        ))}
        {Array.from({ length: dim }, (_, i) => {
          const day = i + 1
          const st = statusByDay[day]
          const isToday = todayDay === day
          const isFuture = Boolean(
            todayParts
            && (year > todayParts.y
              || (year === todayParts.y && month > todayParts.m)
              || (year === todayParts.y && month === todayParts.m && day > todayParts.d)),
          )
          if (compact) {
            return (
              <div
                key={day}
                role="gridcell"
                className={`m3-mini-cal__day${isToday ? ' is-today' : ''}${st ? ' has-status' : ''}`}
                data-status={st || undefined}
                aria-label={st ? `${day}, ${st}` : `${day}`}
                title={st ?? undefined}
              >
                {day}
              </div>
            )
          }
          return (
            <div
              key={day}
              role="gridcell"
              className={`m3-cal-day${isToday ? ' is-today' : ''}${isFuture ? ' is-future' : ''}${st ? ' has-mark' : ''}`}
              data-status={st || undefined}
              aria-label={st ? `Day ${day}, status ${st}` : `Day ${day}${isFuture ? ', future' : ', no record'}`}
              title={st ?? (isFuture ? 'Future' : 'No record')}
            >
              <span>{day}</span>
              {st ? <span className="m3-cal-day__status">{st}</span> : null}
            </div>
          )
        })}
      </div>
      {legend}
    </div>
  )
}

export const monthCalendarMath = {
  daysInMonth,
  firstWeekday,
}
