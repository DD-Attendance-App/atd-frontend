import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MonthAttendanceCalendar, monthCalendarMath } from './MonthAttendanceCalendar'

describe('MonthAttendanceCalendar math', () => {
  it('handles February leap and non-leap lengths', () => {
    expect(monthCalendarMath.daysInMonth(2, 2024)).toBe(29)
    expect(monthCalendarMath.daysInMonth(2, 2025)).toBe(28)
    expect(monthCalendarMath.daysInMonth(12, 2026)).toBe(31)
  })

  it('aligns first weekday for Dec 2026 (Tue = 2)', () => {
    expect(monthCalendarMath.firstWeekday(12, 2026)).toBe(2)
  })
})

describe('MonthAttendanceCalendar layout', () => {
  it('renders seven weekday headers and a 7-column grid', () => {
    const { container } = render(
      <MonthAttendanceCalendar
        month={12}
        year={2026}
        statusByDay={{ 10: 'P', 13: 'A' }}
        todayISO="2026-12-19"
      />,
    )
    const grid = container.querySelector('.m3-cal-grid')
    expect(grid).toBeTruthy()
    expect(grid?.className).toContain('m3-cal-grid')
    const headers = screen.getAllByRole('columnheader')
    expect(headers).toHaveLength(7)
    expect(headers.map(h => h.textContent)).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S'])
    const cells = screen.getAllByRole('gridcell')
    expect(cells.length).toBe(31)
    expect(screen.getByLabelText('Day 10, status P')).toBeTruthy()
    expect(screen.getByLabelText('Day 13, status A')).toBeTruthy()
    expect(screen.getByLabelText('Day 19, no record')).toBeTruthy()
    // Status letters are separate nodes, not glued onto the day number text node
    const day10 = screen.getByLabelText('Day 10, status P')
    expect(day10.querySelector('.m3-cal-day__status')?.textContent).toBe('P')
    expect(day10.childNodes.length).toBeGreaterThan(1)
  })

  it('compact mini-cal also uses seven columns', () => {
    const { container } = render(
      <MonthAttendanceCalendar
        month={12}
        year={2026}
        statusByDay={{ 1: 'P' }}
        todayISO="2026-12-19"
        compact
      />,
    )
    expect(container.querySelector('.m3-mini-cal')).toBeTruthy()
    expect(container.querySelectorAll('.m3-mini-cal__dow')).toHaveLength(7)
  })
})
