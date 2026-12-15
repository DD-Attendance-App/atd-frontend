/** Known India national / common festival dates (extend yearly). */
export type HolidayEntry = {
  date: string
  name: string
  kind: 'national' | 'festival'
}

const HOLIDAYS: HolidayEntry[] = [
  { date: '2025-01-26', name: 'Republic Day', kind: 'national' },
  { date: '2025-03-14', name: 'Holi', kind: 'festival' },
  { date: '2025-08-15', name: 'Independence Day', kind: 'national' },
  { date: '2025-10-02', name: 'Gandhi Jayanti', kind: 'national' },
  { date: '2025-10-20', name: 'Diwali', kind: 'festival' },
  { date: '2025-12-25', name: 'Christmas', kind: 'festival' },
  { date: '2026-01-26', name: 'Republic Day', kind: 'national' },
  { date: '2026-03-03', name: 'Holi', kind: 'festival' },
  { date: '2026-03-21', name: 'Eid ul-Fitr', kind: 'festival' },
  { date: '2026-04-03', name: 'Good Friday', kind: 'festival' },
  { date: '2026-08-15', name: 'Independence Day', kind: 'national' },
  { date: '2026-10-02', name: 'Gandhi Jayanti', kind: 'national' },
  { date: '2026-11-08', name: 'Diwali', kind: 'festival' },
  { date: '2026-12-25', name: 'Christmas', kind: 'festival' },
  { date: '2027-01-26', name: 'Republic Day', kind: 'national' },
  { date: '2027-03-22', name: 'Holi', kind: 'festival' },
  { date: '2027-08-15', name: 'Independence Day', kind: 'national' },
  { date: '2027-10-02', name: 'Gandhi Jayanti', kind: 'national' },
  { date: '2027-10-28', name: 'Diwali', kind: 'festival' },
  { date: '2027-12-25', name: 'Christmas', kind: 'festival' },
]

const byDate = new Map(HOLIDAYS.map(h => [h.date, h]))

export function getHolidayForDate(isoDate: string): HolidayEntry | null {
  return byDate.get(isoDate) ?? null
}

export function upcomingHolidays(fromIso: string, limit = 3): HolidayEntry[] {
  return HOLIDAYS.filter(h => h.date >= fromIso).slice(0, limit)
}