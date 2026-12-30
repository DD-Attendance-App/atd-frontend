import { useMemo, useState } from 'react'
import { Save } from 'lucide-react'
import { openDatePicker } from '../../components/DateField'
import { LoadingState, PageStack, PageSticky, ProcessOverlay, Spinner } from '../../components/ui'
import { todayISO } from '../../lib/format'
import { AttendanceFeedback, useAttendanceRegister, type RegisterSetting } from '../../hooks/useAttendanceRegister'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { AttendanceMobileContent } from '../../mobile/app/admin/AttendanceMobileContent'

/** First click from empty → P, then common statuses, then any custom types */
const CYCLE_PRIORITY = ['P', 'A', 'H', 'L', 'OT', '2P', '2OT', '3OT', 'HD', 'WO', 'LP']

/** Fast bulk actions shown as “All …” chips (only if that code is active) */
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
  const active = [...settings]
    .filter(s => s.is_active)
    .sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))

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

export function AttendancePage() {
  return <NativePageSwitch mobile={AttendanceMobileContent} desktop={AttendancePageDesktop} />
}

function AttendancePageDesktop() {
  const [date, setDate] = useState(todayISO())
  const [rangeFrom, setRangeFrom] = useState('')
  const [rangeTo, setRangeTo] = useState('')
  const [rangeStatus, setRangeStatus] = useState('P')
  const [rangeMsg, setRangeMsg] = useState('')
  const register = useAttendanceRegister(date)
  const {
    employees: activeEmps, settings: activeSettings, warehouseLabel, statusFor, dirtyCount, draft,
    marked, markAll, clearDraft, pending, canEdit, save, loading, registerReady, fetching, applyDateRange, calendarHint,
  } = register
  const countLabel = registerReady ? `${marked}/${activeEmps.length} marked` : 'Loading…'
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
    if (!code || !s) return { background: 'var(--gray-50)', color: 'var(--text-muted)' }
    return { background: s.color, color: s.text_color }
  }

  return (
    <PageStack className="attendance-page">
      <PageSticky>
        <div className="page-head page-head--row att-head">
          <div className="page-head__main att-head__main">
            <h1>Attendance</h1>
            <p className="att-head__meta">
              <span className="att-head__wh">{warehouseLabel}</span>
              <span className="att-head__dot" aria-hidden />
              <span>Tap a name to cycle · first tap = Present</span>
              <span className="att-head__dot" aria-hidden />
              <span className="att-head__count" aria-busy={fetching}>{countLabel}</span>
            </p>
          </div>
          <div className="date-input-wrap page-head__actions att-head__date">
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              onClick={e => openDatePicker(e.currentTarget)}
              onFocus={e => openDatePicker(e.currentTarget)}
              className="btn btn--ghost date-input"
              aria-label="Attendance date"
            />
          </div>
        </div>

        {rangeMsg && <div className={`alert ${/fail|error|conflict/i.test(rangeMsg) ? 'alert--danger' : 'alert--ok'}`}>{rangeMsg}</div>}
        <div className="panel desktop-only" style={{ marginBottom: 12, padding: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Date range (unprotected employees on this site)</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'end' }}>
            <label className="field"><span>From</span><input type="date" value={rangeFrom} onChange={e => setRangeFrom(e.target.value)} /></label>
            <label className="field"><span>To</span><input type="date" value={rangeTo} onChange={e => setRangeTo(e.target.value)} /></label>
            <label className="field"><span>Status</span>
              <select value={rangeStatus} onChange={e => setRangeStatus(e.target.value)}>
                {activeSettings.filter(s => s.is_active).map(s => <option key={s.code} value={s.code}>{s.code}</option>)}
              </select>
            </label>
            <button type="button" className="btn btn--secondary btn--sm" disabled={!canEdit || !rangeFrom || !rangeTo || pending}
              onClick={() => void applyDateRange(rangeFrom, rangeTo, rangeStatus).then(res => {
                if (!res) return
                const failed = res.results.filter(r => !r.ok)
                setRangeMsg(failed.length
                  ? `Applied ${res.summary.succeeded}/${res.summary.days} days. ${failed.length} failed (revision or payroll lock). ${res.retry_hint ?? ''}`
                  : `Applied ${res.summary.succeeded} days successfully.`)
              }).catch((e: Error) => setRangeMsg(e.message))}>
              Apply range
            </button>
          </div>
        </div>

        <div className="attendance-quick desktop-only">
          <div className="attendance-quick__label">Mark all</div>
          <div className="attendance-quick__row">
            {quickActions.map(q => (
              <button
                key={q.code}
                type="button"
                className="attendance-quick__btn"
                style={{ background: q.setting.color, color: q.setting.text_color }}
                onClick={() => markAll(q.code)}
                disabled={!canEdit || activeEmps.length === 0}
              >
                {q.short}
              </button>
            ))}
            <button
              type="button"
              className="attendance-quick__btn attendance-quick__btn--clear"
              onClick={clearDraft}
              disabled={pending || dirtyCount === 0}
            >
              Undo
            </button>
          </div>
        </div>

        <div className="att-toolbar mobile-only">
          <span className="att-toolbar__stat" aria-busy={fetching}>{countLabel}</span>
          <label className="visually-hidden" htmlFor="att-bulk-mark">Bulk mark all employees</label>
          <select
            id="att-bulk-mark"
            className="att-bulk-select"
            defaultValue=""
            disabled={!canEdit || activeEmps.length === 0}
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
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={clearDraft}
            disabled={pending || dirtyCount === 0}
          >
            Undo
          </button>
        </div>

        <div className="attendance-legend desktop-only" role="list" aria-label="Status legend">
          {legendSettings.map(s => (
            <span
              key={s.code}
              role="listitem"
              className="badge attendance-legend__item"
              style={{ background: s.color, color: s.text_color }}
            >
              {s.code} · {s.label}
            </span>
          ))}
        </div>

        <details className="att-legend-fold mobile-only">
          <summary>Status legend ({legendSettings.length})</summary>
          <div className="att-legend-fold__row" role="list" aria-label="Status legend">
            {legendSettings.map(s => (
              <span
                key={s.code}
                role="listitem"
                className="badge attendance-legend__item"
                style={{ background: s.color, color: s.text_color }}
              >
                {s.code}
              </span>
            ))}
          </div>
        </details>
      </PageSticky>

      <AttendanceFeedback register={register} />
      {loading && <LoadingState label="Loading attendance." rows={5} />}

      <div className="attendance-list" aria-busy={fetching && !!activeEmps.length}>
        {activeEmps.map(emp => {
          const status = statusFor(emp.id)
          const dirty = draft[emp.id] !== undefined
          return (
            <button
              key={emp.id}
              type="button"
              disabled={!canEdit || emp.protected}
              title={emp.protected ? 'Approved attendance or finalized payroll' : undefined}
              onClick={() => register.cycle(emp.id, cycleCodes)}
              className={`panel attendance-row${dirty ? ' attendance-row--dirty' : ''}`}
            >
              <div className="attendance-row__info">
                <div className="attendance-row__name">{emp.name}</div>
                <div className="attendance-row__code">{emp.emp_code}{emp.protected ? ' (locked)' : ''}</div>
              </div>
              <span
                className={`attendance-row__status${dirty ? ' attendance-row__status--dirty' : ''}`}
                style={styleFor(status)}
              >
                {status || calendarHint(emp.id) || '—'}
              </span>
            </button>
          )
        })}
      </div>

      <div className="attendance-save-bar">
        <button
          type="button"
          className={`btn btn--primary attendance-save-bar__btn${pending ? ' is-loading' : ''}`}
          disabled={!canEdit || dirtyCount === 0}
          onClick={() => void save()}
        >
          {pending ? <Spinner size={16} /> : <Save size={16} />}
          {pending ? 'Saving…' : dirtyCount ? `Save changes (${dirtyCount})` : 'No changes'}
        </button>
      </div>

      <ProcessOverlay show={pending} label="Saving attendance…" />
    </PageStack>
  )
}
