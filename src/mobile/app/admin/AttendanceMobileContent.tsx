import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, Ellipsis, LockKeyhole } from 'lucide-react'
import { Action, androidUi, Card, Choice, feedback, IconAction, Identity, Rows, SearchField, Section } from '../../ui/Android'
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Layers, SlidersHorizontal } from 'lucide-react'
import { openDatePicker } from '../../../components/DateField'
import { Spinner } from '../../../components/ui'
import { todayISO } from '../../../lib/format'
import { AttendanceFeedback, useAttendanceRegister, type RegisterSetting } from '../../../hooks/useAttendanceRegister'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileEmptyBlock, MobileErrorBlock } from '../shared/mobile-states'
import { M3BottomSheet } from '../../ui/M3BottomSheet'
import { M3SearchBar } from '../../ui/M3SearchBar'
import { M3StatStrip } from '../../ui/M3StatStrip'

const CYCLE_PRIORITY = ['P', 'A', 'H', 'L', 'OT', '2P', '2OT', '3OT', 'HD', 'WO', 'LP']

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()
}

function daysInclusive(from: string, to: string) {
  if (!from || !to || from > to) return 0
  const a = new Date(from + 'T00:00:00')
  const b = new Date(to + 'T00:00:00')
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1
}

export function AttendanceMobileContent() {
  const [date, setDate] = useState(todayISO())
  const android = androidUi()
  const register = useAttendanceRegister(date, true, android)
  const [picker, setPicker] = useState<string | null>(null)
  const current = useRef(register)
  useLayoutEffect(() => { current.current = register }, [register])
  const setMark = useCallback((id: string, value: string) => {
    const latest = current.current
    if (!latest.canEdit) return
    latest.markSelected([id], latest.statusFor(id) === value ? '' : value)
    feedback()
  }, [])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'pending' | 'protected'>('all')
  const [legendOpen, setLegendOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [rangeOpen, setRangeOpen] = useState(false)
  const [rangeFrom, setRangeFrom] = useState('')
  const [rangeTo, setRangeTo] = useState('')
  const [rangeStatus, setRangeStatus] = useState('P')
  const [rangeMsg, setRangeMsg] = useState('')
  const [bulkStatus, setBulkStatus] = useState('P')
  const [bulkIds, setBulkIds] = useState<string[]>([])
  const [rangeIds, setRangeIds] = useState<string[]>([])
  const [filterOpen, setFilterOpen] = useState(false)

  const {
    employees: activeEmps, settings: activeSettings, warehouseLabel, statusFor, dirtyCount,
    marked, pending, canEdit, refreshing, save, loading, registerReady, applyDateRange, error, reload, cycle,
    calendarHint, pendingMark,
  } = register
  const countLabel = registerReady ? `${marked} of ${activeEmps.length} marked` : 'Loading…'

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

  const styleFor = (code: string) => {
    const s = activeSettings.find(x => x.code === code)
    if (!code || !s) return { background: 'var(--m3-surface-2)', color: 'var(--m3-text-muted)' }
    return { background: s.color, color: s.text_color }
  }

  const q = search.trim().toLowerCase()
  const visible = activeEmps.filter(emp => {
    if (q && !emp.name.toLowerCase().includes(q) && !emp.emp_code.toLowerCase().includes(q)) return false
    if (filter === 'pending') return pendingMark(emp.id)
    if (filter === 'protected') return emp.protected
    return true
  })

  let present = 0
  let absent = 0
  let pendingCount = 0
  for (const emp of activeEmps) {
    const status = statusFor(emp.id)
    if (status === 'P' || status === '2P') present++
    if (status === 'A') absent++
    if (pendingMark(emp.id)) pendingCount++
  }

  const dateLabel = date ? new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  }) : 'Select date'

  const stickyFooter = android ? (
    <Action tone="primary" icon={Check} disabled={!canEdit || refreshing || !dirtyCount} onClick={() => void save().then(ok => { if (ok) feedback() })}>
      {pending && <Spinner size={16} />}
      {pending ? 'Saving...' : refreshing ? 'Checking attendance...' : dirtyCount ? `Save attendance (${dirtyCount})` : 'Save attendance'}
    </Action>
  ) : (
    <button
      type="button"
      className="m3-btn m3-btn--primary"
      disabled={!canEdit || dirtyCount === 0}
      onClick={() => void save()}
    >
      {pending ? <Spinner size={16} /> : null}
      {pending ? ' Saving…' : dirtyCount ? `Save attendance (${dirtyCount})` : 'Save attendance'}
    </button>
  )

  useMobileChrome({
    title: 'Attendance',
    subtitle: warehouseLabel,
    stickyFooter,
  })

  const unprotected = activeEmps.filter(e => !e.protected)
  const bulkSelected = useMemo(() => new Set(bulkIds), [bulkIds])
  const rangeSelected = useMemo(() => new Set(rangeIds), [rangeIds])
  const pickedEmployee = activeEmps.find(e => e.id === picker)

  function openBulk() {
    setBulkStatus(activeSettings.find(s => s.code === 'P')?.code ?? activeSettings[0]?.code ?? 'P')
    setBulkIds(unprotected.map(e => e.id))
    setBulkOpen(true)
  }

  function openRange() {
    setRangeFrom(date)
    setRangeTo(date)
    setRangeStatus(activeSettings.find(s => s.code === 'P')?.code ?? 'P')
    setRangeIds(unprotected.map(e => e.id))
    setRangeMsg('')
    setRangeOpen(true)
  }

  function toggleId(list: string[], id: string, set: (v: string[]) => void) {
    set(list.includes(id) ? list.filter(x => x !== id) : [...list, id])
  }

  if (error && !loading && !activeEmps.length) {
    return <MobileErrorBlock message={error} onRetry={() => void reload()} />
  }

  return (
    <>
      {android ? (
        <div className="at-page at-register">
          <div className="at-toolbar">
            <IconAction icon={ChevronLeft} label="Previous day" onClick={() => shiftDate(date, -1, setDate)} />
            <label className="at-date at-action at-soft">
              <Calendar size={18} /> {dateLabel}
              <input type="date" value={date} aria-label="Attendance date" onChange={e => setDate(e.target.value)}
                onClick={e => openDatePicker(e.currentTarget)} />
            </label>
            <IconAction icon={ChevronRight} label="Next day" onClick={() => shiftDate(date, 1, setDate)} />
          </div>
          <Card className="at-stats">
            <span><strong>{activeEmps.length}</strong>Total</span>
            <span><strong className="at-paid">{present}</strong>Present</span>
            <span><strong className="at-absent">{absent}</strong>Absent</span>
            <span><strong className="at-due">{pendingCount}</strong>Pending</span>
          </Card>
          <SearchField value={search} onChange={setSearch} placeholder="Search employee"
            trailing={<IconAction icon={SlidersHorizontal} label="Filter employees" aria-pressed={filter !== 'all'} onClick={() => setFilterOpen(true)} />} />
          <div className="at-toolbar">
            <Action icon={Layers} disabled={!canEdit || !unprotected.length} onClick={openBulk}>Bulk mark</Action>
            <Action icon={Calendar} disabled={!canEdit || !unprotected.length} onClick={openRange}>Date range</Action>
          </div>
          <AttendanceFeedback register={register} mobile />
          {loading && <M3Div className="m3-skeleton" style={{ height: 160, borderRadius: 12 }} aria-busy="true" aria-label="Loading attendance" />}
          <Section title={filter === 'all' ? 'Employees' : filter === 'protected' ? 'Protected' : 'Pending'}
            aside={<span className="at-caption">{countLabel}</span>}>
            <Card className="at-list">
              <Rows key={date} items={visible} render={emp => (
                <RegisterRow key={emp.id} employee={emp} status={statusFor(emp.id)} hint={calendarHint(emp.id)}
                  settings={legendSettings} editable={canEdit} onPick={setPicker} onMark={setMark} />
              )} />
              {!loading && !visible.length && <MobileEmptyBlock
                title={activeEmps.length ? 'No matching employees' : 'No employees in this workspace'}
                body={activeEmps.length ? 'Try another name or clear filters.' : 'Add staff or switch site to mark attendance.'} />}
            </Card>
          </Section>
          <details className="at-legend">
            <summary>Attendance legend</summary>
            {legendSettings.map(s => <div className="at-line" key={s.code}><b>{s.code}</b>{s.label}</div>)}
          </details>
          {picker && pickedEmployee && (
            <M3BottomSheet title={pickedEmployee.name} subtitle="Attendance type" onClose={() => setPicker(null)}>
              <div className="at-menu">
                {legendSettings.map(s => <Choice key={s.code} active={statusFor(picker) === s.code}
                  disabled={!canEdit || pickedEmployee.protected}
                  onClick={() => { if (statusFor(picker) !== s.code) setMark(picker, s.code); setPicker(null) }}>
                  {s.label} <small>{s.code}</small>
                </Choice>)}
                <Action tone="plain" disabled={!canEdit || pickedEmployee.protected || !statusFor(picker)} onClick={() => { setMark(picker, ''); setPicker(null) }}>
                  Clear mark
                </Action>
              </div>
            </M3BottomSheet>
          )}
        </div>
      ) : <>
      <M3Div className="m3-date-nav">
        <button type="button" className="m3-icon-btn" aria-label="Previous day" onClick={() => shiftDate(date, -1, setDate)}>
          <ChevronLeft size={20} />
        </button>
        <label className="m3-date-nav__pill m3-btn m3-btn--tonal">
          <Calendar size={16} />
          <input
            type="date"
            value={date}
            aria-label="Attendance date"
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            onChange={e => setDate(e.target.value)}
            onClick={e => openDatePicker(e.currentTarget)}
          />
          {dateLabel}
        </label>
        <button type="button" className="m3-icon-btn" aria-label="Next day" onClick={() => shiftDate(date, 1, setDate)}>
          <ChevronRight size={20} />
        </button>
      </M3Div>

      <M3StatStrip items={[
        { label: 'Total', value: activeEmps.length },
        { label: 'Present', value: present, tone: 'ok' },
        { label: 'Absent', value: absent, tone: 'warn' },
        { label: 'Pending', value: pendingCount, tone: 'danger' },
      ]} />

      <M3SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search employee"
        trailing={(
          <button type="button" className="m3-icon-btn" aria-label="Filter" onClick={() => setFilterOpen(true)} style={{ width: 36, height: 36 }}>
            <SlidersHorizontal size={16} />
          </button>
        )}
      />

      <M3Div className="m3-action-pair">
        <button type="button" className="m3-btn m3-btn--tonal" disabled={!canEdit || unprotected.length === 0} onClick={openBulk}>
          <Layers size={16} /> Bulk mark
        </button>
        <button type="button" className="m3-btn m3-btn--tonal" disabled={!canEdit || unprotected.length === 0} onClick={openRange}>
          <Calendar size={16} /> Date range
        </button>
      </M3Div>

      <M3Row justify="space-between" style={{ marginBottom: 8 }}>
        <M3Small style={{ margin: 0 }}>Employees</M3Small>
        <M3Muted>{countLabel}</M3Muted>
      </M3Row>

      <M3Div className="m3-collapse" style={{ marginBottom: 10 }}>
        <button type="button" className="m3-collapse__head" aria-expanded={legendOpen} onClick={() => setLegendOpen(v => !v)}>
          <span>Attendance legend</span>
          {legendOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {legendOpen && (
          <M3Div className="m3-collapse__body">
            <M3Row gap={6} wrap>
              {legendSettings.map(s => (
                <span key={s.code} className="m3-legend-chip" style={{ background: s.color, color: s.text_color }}>
                  {s.code} {s.label}
                </span>
              ))}
            </M3Row>
          </M3Div>
        )}
      </M3Div>

      <AttendanceFeedback register={register} mobile />
      {loading && <M3Div className="m3-skeleton" style={{ height: 160, borderRadius: 12 }} aria-busy="true" aria-label="Loading attendance" />}

      <M3List>
        {visible.map(emp => {
          const status = statusFor(emp.id)
          return (
            <M3Div key={emp.id} className="m3-list-row m3-emp-mark">
              <M3Row gap={10}>
                <M3Div className="m3-avatar" style={{ width: 40, height: 40, fontSize: '0.6875rem' }}>{initials(emp.name)}</M3Div>
                <M3Block style={{ flex: 1, minWidth: 0 }}>
                  <button
                    type="button"
                    className="m3-emp-cycle"
                    disabled={!canEdit || emp.protected}
                    aria-label={`Cycle ${emp.name}`}
                    onClick={() => cycle(emp.id, ['', ...legendSettings.map(s => s.code)])}
                  >
                    {emp.name} {status || calendarHint(emp.id) || '\u2014'}
                  </button>
                  <M3Muted>{emp.emp_code}{emp.protected ? ' · Protected' : ''}</M3Muted>
                </M3Block>
              </M3Row>
              <div className="m3-mark-pills">
                {legendSettings.map(s => (
                  <button
                    key={s.code}
                    type="button"
                    className={`m3-mark-pill${status === s.code ? ' is-on' : ''}`}
                    disabled={!canEdit || emp.protected}
                    aria-pressed={status === s.code}
                    aria-label={`${s.label} for ${emp.name}`}
                    style={styleFor(s.code)}
                    onClick={() => register.markSelected([emp.id], status === s.code ? '' : s.code)}
                  >
                    {s.code}
                  </button>
                ))}
              </div>
            </M3Div>
          )
        })}
        {!loading && visible.length === 0 && (
          <MobileEmptyBlock
            title={activeEmps.length === 0 ? 'No employees in this workspace' : 'No matching employees'}
            body={activeEmps.length === 0 ? 'Add staff or switch site to mark attendance.' : 'Try another name or clear filters.'}
          />
        )}
      </M3List>

      </>}

      {filterOpen && (
        <M3BottomSheet title="Filter employees" onClose={() => setFilterOpen(false)}>
          <div className={android ? "at-menu" : undefined}>
          {([
            ['all', 'All'],
            ['pending', 'Pending (unmarked)'],
            ['protected', 'Protected'],
          ] as const).map(([id, label]) => android ? (
            <Choice key={id} active={filter === id} onClick={() => { setFilter(id); setFilterOpen(false) }}>{label}</Choice>
          ) : (
            <button
              key={id}
              type="button"
              className="m3-list-row m3-list-row--tap"
              onClick={() => { setFilter(id); setFilterOpen(false) }}
            >
              <span style={{ flex: 1, fontWeight: 600 }}>{label}</span>
              {filter === id && <span className="m3-chip m3-chip--info">On</span>}
            </button>
          ))}
          </div>
        </M3BottomSheet>
      )}

      {bulkOpen && (
        <M3BottomSheet
          title="Bulk mark"
          subtitle={`${bulkIds.length} selected · ${activeEmps.length - unprotected.length} protected`}
          onClose={() => setBulkOpen(false)}
          footer={(
            <button
              type="button"
              className="m3-btn m3-btn--primary"
              disabled={!canEdit || !bulkIds.length || !bulkStatus}
              onClick={() => {
                if (!window.confirm(`Mark ${bulkIds.length} employees as ${bulkStatus} for ${dateLabel}?`)) return
                register.markSelected(bulkIds, bulkStatus)
                setBulkOpen(false)
              }}
            >
              Apply to {bulkIds.length}
            </button>
          )}
        >
          <M3Small>Attendance type</M3Small>
          <select className="m3-select" value={bulkStatus} onChange={e => setBulkStatus(e.target.value)} aria-label="Bulk status">
            {legendSettings.map(s => <option key={s.code} value={s.code}>{s.code} · {s.label}</option>)}
          </select>
          <M3Row justify="space-between" style={{ margin: '12px 0 6px' }}>
            <M3Small style={{ margin: 0 }}>Employees</M3Small>
            <button type="button" className="m3-btn m3-btn--ghost" onClick={() => setBulkIds(unprotected.map(e => e.id))}>Select all</button>
          </M3Row>
          <Rows items={activeEmps} render={emp => (
            <button
              key={emp.id}
              type="button"
              className="m3-list-check"
              aria-pressed={bulkSelected.has(emp.id)}
              disabled={emp.protected}
              onClick={() => !emp.protected && toggleId(bulkIds, emp.id, setBulkIds)}
            >
              <span className={`m3-check${bulkSelected.has(emp.id) ? ' is-on' : ''}`} />
              <M3Block style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{emp.name}</div>
                <M3Muted>{emp.emp_code}{emp.protected ? ' · protected — skipped' : ''}</M3Muted>
              </M3Block>
            </button>
          )} />
        </M3BottomSheet>
      )}

      {rangeOpen && (
        <M3BottomSheet
          title="Date range"
          subtitle="Unprotected staff only. Approved leave and finalized payroll are skipped."
          onClose={() => setRangeOpen(false)}
          footer={(
            <button
              type="button"
              className="m3-btn m3-btn--primary"
              disabled={!canEdit || refreshing || !rangeFrom || !rangeTo || rangeFrom > rangeTo || !rangeIds.length || pending}
              onClick={() => void applyDateRange(rangeFrom, rangeTo, rangeStatus, rangeIds).then(res => {
                if (!res) return
                const failed = res.results.filter(r => !r.ok)
                setRangeMsg(failed.length
                  ? `${res.summary.succeeded}/${res.summary.days} days ok. ${failed.length} failed. ${res.retry_hint ?? ''}`
                  : `Applied ${res.summary.succeeded} of ${res.summary.days} days to ${rangeIds.length} employees.`)
              }).catch((err: Error) => setRangeMsg(err.message))}
            >
              Apply range
            </button>
          )}
        >
          <M3Row gap={8} style={{ marginBottom: 10 }}>
            <input type="date" className="m3-select" style={{ flex: 1, minWidth: 0 }} value={rangeFrom} onChange={e => setRangeFrom(e.target.value)} aria-label="From" />
            <input type="date" className="m3-select" style={{ flex: 1, minWidth: 0 }} value={rangeTo} onChange={e => setRangeTo(e.target.value)} aria-label="To" />
          </M3Row>
          <select className="m3-select" value={rangeStatus} onChange={e => setRangeStatus(e.target.value)} aria-label="Range status">
            {legendSettings.map(s => <option key={s.code} value={s.code}>{s.code} · {s.label}</option>)}
          </select>
          <M3Muted style={{ margin: '10px 0', display: 'block' }}>
            {daysInclusive(rangeFrom, rangeTo)} {rangeFrom === rangeTo ? "day" : "days"} · {rangeIds.length} employees · {activeEmps.filter(e => e.protected).length} protected excluded
          </M3Muted>
          {rangeMsg && <p className={`m3-field-hint${/fail|error/i.test(rangeMsg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`}>{rangeMsg}</p>}
          <Rows items={activeEmps} render={emp => (
            <button
              key={emp.id}
              type="button"
              className="m3-list-check"
              aria-pressed={rangeSelected.has(emp.id)}
              disabled={emp.protected}
              onClick={() => !emp.protected && toggleId(rangeIds, emp.id, setRangeIds)}
            >
              <span className={`m3-check${rangeSelected.has(emp.id) ? ' is-on' : ''}`} />
              <M3Block style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{emp.name}</div>
                <M3Muted>{emp.emp_code}{emp.protected ? ' · protected — skipped' : ''}</M3Muted>
              </M3Block>
            </button>
          )} />
        </M3BottomSheet>
      )}
    </>
  )
}

function shiftDate(iso: string, delta: number, setDate: (v: string) => void) {
  const d = new Date((iso || todayISO()) + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + delta)
  setDate(d.toISOString().slice(0, 10))
}

type RegisterRowProps = {
  employee: ReturnType<typeof useAttendanceRegister>['employees'][number]
  status: string
  hint: string
  settings: RegisterSetting[]
  editable: boolean
  onPick: (id: string) => void
  onMark: (id: string, value: string) => void
}

const RegisterRow = memo(function RegisterRow({ employee, status, hint, settings, editable, onPick, onMark }: RegisterRowProps) {
  const label = settings.find(s => s.code === status)?.label || status || hint || 'Unmarked'
  const disabled = !editable || employee.protected
  return (
    <div className="at-register-row">
      <Identity name={employee.name} detail={<>{employee.emp_code} · {label}{employee.protected && ' · Protected'}</>} />
      {employee.protected ? <LockKeyhole className="at-muted" size={18} aria-label="Protected" /> : (
        <div className="at-marks">
          {settings.filter(s => s.code === 'P' || s.code === 'A').map(s => (
            <Action key={s.code} disabled={disabled} aria-label={`${s.label} for ${employee.name}`}
              aria-pressed={status === s.code} onClick={() => onMark(employee.id, s.code)}>
              {s.code}
            </Action>
          ))}
          <IconAction label={`All attendance types for ${employee.name}`} icon={Ellipsis}
            aria-pressed={Boolean(status && status !== 'P' && status !== 'A')}
            disabled={disabled} onClick={() => onPick(employee.id)} />
        </div>
      )}
    </div>
  )
})
