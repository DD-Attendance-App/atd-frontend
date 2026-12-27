import { useMemo, useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { openDatePicker } from '../../../components/DateField'
import { Spinner } from '../../../components/ui'
import { todayISO } from '../../../lib/format'
import { AttendanceFeedback, useAttendanceRegister, type RegisterSetting } from '../../../hooks/useAttendanceRegister'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'

const CYCLE_PRIORITY = ['P', 'A', 'H', 'L', 'OT', '2P', '2OT', '3OT', 'HD', 'WO', 'LP']
const QUICK_ALL: { code: string; short: string }[] = [
  { code: 'P', short: 'Present all' },
  { code: 'H', short: 'Half day all' },
  { code: 'HD', short: 'Holiday all' },
  { code: 'WO', short: 'Week off all' },
  { code: 'A', short: 'Absent all' },
  { code: 'L', short: 'Leave all' },
  { code: 'OT', short: 'OT all' },
]

function buildCycle(settings: RegisterSetting[]): string[] {
  const active = [...settings].filter(s => s.is_active).sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
  const byCode = new Map(active.map(s => [s.code, s]))
  const ordered: string[] = []
  for (const code of CYCLE_PRIORITY) {
    if (byCode.has(code)) {
      ordered.push(code)
      byCode.delete(code)
    }
  }
  for (const s of active) {
    if (byCode.has(s.code)) ordered.push(s.code)
  }
  return ['', ...ordered]
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()
}

export function AttendanceMobileContent() {
  const [date, setDate] = useState(todayISO())
  const register = useAttendanceRegister(date)
  const [rangeFrom, setRangeFrom] = useState('')
  const [rangeTo, setRangeTo] = useState('')
  const [rangeStatus, setRangeStatus] = useState('P')
  const [rangeMsg, setRangeMsg] = useState('')
  const {
    employees: activeEmps, settings: activeSettings, warehouseLabel, statusFor, dirtyCount, draft,
    marked, markAll, clearDraft, pending, canEdit, save, loading, applyDateRange,
  } = register
  const cycleCodes = useMemo(() => buildCycle(activeSettings), [activeSettings])

  const legendSettings = useMemo(() => {
    const map = new Map(activeSettings.map(s => [s.code, s]))
    const ordered: RegisterSetting[] = []
    for (const code of CYCLE_PRIORITY) {
      const s = map.get(code)
      if (s) {
        ordered.push(s)
        map.delete(code)
      }
    }
    for (const s of activeSettings) {
      if (map.has(s.code)) ordered.push(s)
    }
    return ordered
  }, [activeSettings])

  const quickActions = useMemo(() => {
    const byCode = new Map(activeSettings.map(s => [s.code, s]))
    return QUICK_ALL.filter(q => byCode.has(q.code)).map(q => ({
      ...q,
      setting: byCode.get(q.code)!,
    }))
  }, [activeSettings])

  const styleFor = (code: string) => {
    const s = activeSettings.find(x => x.code === code)
    if (!code || !s) return { background: 'var(--m3-surface-2)', color: 'var(--m3-text-muted)' }
    return { background: s.color, color: s.text_color }
  }

  const dateLabel = date ? new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  }) : 'Select date'

  const stickyFooter = (
    <button
      type="button"
      className="m3-btn m3-btn--primary"
      disabled={!canEdit || dirtyCount === 0}
      onClick={() => void save()}
    >
      {pending ? <Spinner size={16} /> : null}
      {pending ? ' Saving.' : dirtyCount ? `Save changes (${dirtyCount})` : 'No changes'}
    </button>
  )

  useMobileChrome({
    title: 'Attendance',
    subtitle: `${marked} of ${activeEmps.length} marked · ${warehouseLabel}`,
    stickyFooter,
  })

  return (
    <>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 48, padding: 0 }} aria-label="Previous day" onClick={() => shiftDate(date, -1, setDate)}>
          <ChevronLeft size={20} />
        </button>
        <label className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 48, cursor: 'pointer' }}>
          <Calendar size={16} />
          <input
            type="date"
            value={date}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            onChange={e => setDate(e.target.value)}
            onClick={e => openDatePicker(e.currentTarget)}
          />
          {dateLabel}
        </label>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 48, padding: 0 }} aria-label="Next day" onClick={() => shiftDate(date, 1, setDate)}>
          <ChevronRight size={20} />
        </button>
      </M3Row>

      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <span className="m3-chip m3-chip--success">{marked}/{activeEmps.length} marked</span>
        <select
          className="m3-select"
          style={{ flex: 1, minHeight: 48 }}
          defaultValue=""
          disabled={!canEdit || activeEmps.length === 0}
          aria-label="Bulk mark"
          onChange={e => {
            const v = e.target.value
            if (v) markAll(v)
            e.target.value = ''
          }}
        >
          <option value="">Bulk mark…</option>
          {quickActions.map(q => (
            <option key={q.code} value={q.code}>{q.short}</option>
          ))}
        </select>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto', padding: '0 14px', minHeight: 48 }} onClick={clearDraft} disabled={pending || dirtyCount === 0}>
          Undo
        </button>
      </M3Row>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12, padding: 12 }}>
        <M3Small style={{ marginBottom: 8 }}>Date range (unprotected staff)</M3Small>
        <M3Row gap={8} wrap style={{ marginBottom: 8 }}>
          <input type="date" className="m3-select" style={{ flex: 1, minHeight: 44 }} value={rangeFrom} onChange={ev => setRangeFrom(ev.target.value)} aria-label="From date" />
          <input type="date" className="m3-select" style={{ flex: 1, minHeight: 44 }} value={rangeTo} onChange={ev => setRangeTo(ev.target.value)} aria-label="To date" />
        </M3Row>
        <M3Row gap={8}>
          <select className="m3-select" style={{ flex: 1, minHeight: 44 }} value={rangeStatus} onChange={ev => setRangeStatus(ev.target.value)} aria-label="Status for range">
            {activeSettings.filter(s => s.is_active).map(s => <option key={s.code} value={s.code}>{s.code}</option>)}
          </select>
          <button
            type="button"
            className="m3-btn m3-btn--tonal"
            style={{ minHeight: 44 }}
            disabled={!canEdit || !rangeFrom || !rangeTo || pending}
            onClick={() => void applyDateRange(rangeFrom, rangeTo, rangeStatus).then(res => {
              if (!res) return
              const failed = res.results.filter(r => !r.ok)
              setRangeMsg(failed.length
                ? `${res.summary.succeeded}/${res.summary.days} days ok. ${failed.length} failed. ${res.retry_hint ?? ''}`
                : `Applied ${res.summary.succeeded} days.`)
            }).catch((err: Error) => setRangeMsg(err.message))}
          >
            Apply
          </button>
        </M3Row>
        {rangeMsg && <M3Muted style={{ marginTop: 8, display: 'block' }}>{rangeMsg}</M3Muted>}
      </M3Div>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12, padding: 12 }}>
        <M3Small style={{ marginBottom: 8 }}>Legend</M3Small>
        <M3Row gap={6} wrap>
          {legendSettings.map(s => (
            <span key={s.code} className="m3-chip m3-chip--muted" style={{ background: `${s.color}33`, color: s.color }}>
              {s.code} {s.label}
            </span>
          ))}
        </M3Row>
      </M3Div>

      <AttendanceFeedback register={register} />
      {loading && <M3Div className="m3-skeleton" style={{ height: 160, borderRadius: 12 }} aria-busy="true" aria-label="Loading attendance" />}

      <M3List>
        {activeEmps.map(emp => {
          const status = statusFor(emp.id)
          const dirty = draft[emp.id] !== undefined
          return (
            <M3Div key={emp.id} className="m3-list-row">
              <M3Div className="m3-avatar" style={{ width: 40, height: 40, fontSize: '0.6875rem' }}>{initials(emp.name)}</M3Div>
              <M3Block style={{ flex: 1, minWidth: 0 }}>
                <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emp.name}</M3Div>
                <M3Muted>{emp.emp_code}{emp.protected ? ' (locked)' : ''}{dirty ? ' · Unsaved' : ''}</M3Muted>
              </M3Block>
              <button
                type="button"
                aria-label={`Status for ${emp.name}`}
                disabled={!canEdit || emp.protected}
                title={emp.protected ? 'Approved attendance or finalized payroll' : undefined}
                onClick={() => register.cycle(emp.id, cycleCodes)}
                style={{
                  minWidth: 48, minHeight: 48, borderRadius: 12, border: 'none', fontWeight: 800,
                  ...styleFor(status),
                }}
              >
                {status || '—'}
              </button>
            </M3Div>
          )
        })}
      </M3List>
    </>
  )
}

function shiftDate(iso: string, delta: number, setDate: (v: string) => void) {
  const d = new Date((iso || todayISO()) + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + delta)
  setDate(d.toISOString().slice(0, 10))
}
