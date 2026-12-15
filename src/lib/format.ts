export function formatCurrency(n: number) {
  return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

export function monthLabel(month: number, year: number) {
  const name = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month] ?? ''
  return `${name} ${year}`
}

/** YYYY-MM-DD → DD-MM-YYYY (safe for ISO date-only strings) */
export function formatDateDisplay(iso: string | null | undefined) {
  if (!iso) return '—'
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso).trim())
  if (!m) return String(iso)
  return `${m[3]}-${m[2]}-${m[1]}`
}

/** YYYY-MM-DD → 10 Dec 2026 */
export function formatDateLong(iso: string | null | undefined) {
  if (!iso) return '—'
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso).trim())
  if (!m) return String(iso)
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Single day or inclusive range (date-only ISO strings). */
export function formatDateRange(
  from: string | null | undefined,
  to?: string | null | undefined,
) {
  if (!from) return '—'
  const start = String(from).trim().slice(0, 10)
  const end = to ? String(to).trim().slice(0, 10) : start
  if (!end || end === start) return formatDateLong(start)
  return `${formatDateLong(start)} – ${formatDateLong(end)}`
}

export function todayISO() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
