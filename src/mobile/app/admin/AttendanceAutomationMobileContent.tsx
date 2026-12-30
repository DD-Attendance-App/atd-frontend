import { AttendanceNotifications } from '../shared/AttendanceNotifications'
import { useEffect, useRef, useState } from 'react'
import { automationError, holidayKindLabel, useAttendanceAutomation, type AttendancePolicy, type Holiday } from '../../../pages/admin/settings/useAttendanceAutomation'
import { useAuth } from '../../../auth/AuthContext'
import { adminScope } from '../../../lib/android-ui'
import { todayISO } from '../../../lib/format'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Div, M3Muted, M3Small } from '../../components/ui-helpers'
import { M3Switch } from '../../ui/M3Switch'
import { M3WeekdayStrip } from '../../ui/M3WeekdayStrip'
import { SettingsSubpageBack } from '../shared/SettingsSubpageBack'
import { Spinner } from '../../../components/ui'
import { parseHolidayCsv } from '../../../lib/csv'

type ToggleKey = { [K in keyof AttendancePolicy]-?: AttendancePolicy[K] extends boolean ? K : never }[keyof AttendancePolicy]

const POLICY_ROWS: Array<{
  key: ToggleKey
  label: string
  description: string
}> = [
  { key: 'self_attendance_enabled', label: 'Self attendance', description: 'Employees can mark attendance' },
  { key: 'self_attendance_require_approval', label: 'Require approval', description: 'Admin verifies employee marks' },
  { key: 'check_in_enabled', label: 'Check-in / check-out', description: 'Record working hours' },
  { key: 'auto_mark_weekly_offs', label: 'Automatic weekly offs', description: 'Apply selected weekly off days' },
  { key: 'auto_mark_holidays', label: 'Automatic holidays', description: 'Apply company holidays' },
  { key: 'attendance_reminder_enabled', label: 'Reminders', description: 'Attendance notifications' },
]

export function AttendanceAutomationMobileContent() {
  const { admin } = useAuth()
  return <AutomationSettings key={adminScope(admin)} />
}

function AutomationSettings() {
  const [holidayDate, setHolidayDate] = useState(todayISO)
  const [holidayName, setHolidayName] = useState('')
  const [holidayKind, setHolidayKind] = useState<Holiday['kind']>('custom')
  const [regionCode, setRegionCode] = useState('')
  const [siteOnly, setSiteOnly] = useState(false)
  const [edit, setEditing] = useState<{ holiday: Holiday; site: string | null } | null>(null)
  const [year, setYear] = useState(() => Number(holidayDate.slice(0, 4)))
  const formYear = Number(holidayDate.slice(0, 4))
  const a = useAttendanceAutomation(year)
  const editing = edit?.site === a.activeWarehouseId ? edit.holiday : null
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [yearInput, setYearInput] = useState(String(year))
  useEffect(() => { setYearInput(String(year)) }, [year])
  useEffect(() => {
    if (!err && !msg) return
    const timer = window.setTimeout(() => { setErr(''); setMsg('') }, 5000)
    return () => window.clearTimeout(timer)
  }, [err, msg])
  const [draftPolicy, setDraftPolicy] = useState<Partial<AttendancePolicy>>({})
  const [expected, setExpected] = useState<Partial<AttendancePolicy>>({})
  const [draftOffs, setDraftOffs] = useState<number[] | null>(null)
  const [baseOffs, setBaseOffs] = useState<number[]>([])
  const [running, setRunning] = useState(false)
  const lock = useRef(false)
  const p = a.policy && { ...a.policy, ...draftPolicy }
  const offs = draftOffs ?? a.companyOffs
  const policyDirty = Object.keys(draftPolicy).length > 0
  const offsDirty = draftOffs !== null
  const dirty = policyDirty || offsDirty
  const saving = running || a.busy
  const disabled = saving || !a.canEdit
  const settingsDisabled = disabled || !a.settingsReady
  const stale = (a.policyReady && (Object.keys(draftPolicy) as Array<keyof AttendancePolicy>).some(key =>
    expected[key] !== a.policy?.[key] && draftPolicy[key] !== a.policy?.[key]))
    || (a.offsReady && offsDirty && baseOffs.join() !== a.companyOffs.join() && offs.join() !== a.companyOffs.join())

  function changePolicy<K extends keyof AttendancePolicy>(key: K, value: AttendancePolicy[K]) {
    setMsg('')
    setErr('')
    const next = { ...draftPolicy }
    const base = { ...expected }
    if (value === a.policy?.[key]) {
      delete next[key]
      delete base[key]
    } else {
      next[key] = value
      if (!(key in base)) base[key] = a.policy?.[key]
    }
    setDraftPolicy(next)
    setExpected(base)
  }

  function changeOffs(weekday: number) {
    const next = offs.includes(weekday) ? offs.filter(d => d !== weekday) : [...offs, weekday].sort()
    setMsg('')
    setErr('')
    if (!offsDirty) setBaseOffs(a.companyOffs)
    setDraftOffs(next.join() === a.companyOffs.join() ? null : next)
  }

  async function run(action: () => Promise<string>) {
    if (lock.current || saving) return
    lock.current = true
    setRunning(true)
    setMsg('')
    setErr('')
    try {
      setMsg(await action())
    } catch (error) {
      const message = automationError(error)
      if (/holiday already exists/i.test(message) && !editing && formYear !== year) setYear(formYear)
      setErr(message)
    } finally {
      lock.current = false
      setRunning(false)
    }
  }

  async function saveAll() {
    if (offsDirty && a.legacyOffs) {
      throw new Error('Weekly offs require a server update. Undo weekday edits to save policy alone.')
    }
    if (policyDirty) {
      await a.savePolicy.mutateAsync({ ...draftPolicy, expected })
      setDraftPolicy({})
      setExpected({})
    }
    if (offsDirty) {
      try {
        await a.saveOffs.mutateAsync({ weekdays: offs, expected: baseOffs })
        setDraftOffs(null)
      } catch (error) {
        if (policyDirty) throw new Error('Policy saved. Weekly offs still need review. ' + automationError(error))
        throw error
      }
    }
    return 'Settings saved'
  }

  function resetHoliday() {
    setEditing(null)
    setHolidayName('')
    setHolidayKind('custom')
    setRegionCode('')
    setSiteOnly(false)
  }

  const name = holidayName.trim()
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(holidayDate) && formYear >= 1000
  const holidayReady = validDate && a.holidaysReady && !a.holidaysRefreshing && !!name && name.length <= 120
  const duplicate = formYear === year && a.holidays.some(h => h.id !== editing?.id && h.is_active && h.holiday_date === holidayDate &&
    (h.warehouse_id ?? null) === (editing?.warehouse_id ?? null) && (h.region_code ?? null) === (editing?.region_code ?? null))
  const unchanged = editing && editing.name === name && editing.holiday_date === holidayDate

  async function saveHoliday() {
    if (editing) {
      await a.editHoliday.mutateAsync({ original: editing, patch: {
        ...(editing.name !== name && { name }),
        ...(editing.holiday_date !== holidayDate && { holiday_date: holidayDate }),
      } })
    } else {
      await a.addHoliday.mutateAsync({
        holiday_date: holidayDate,
        name,
        kind: holidayKind,
        region_code: regionCode.trim() || null,
        warehouse_id: siteOnly ? a.activeWarehouseId : null,
      })
    }
    setYear(formYear)
    resetHoliday()
    return editing ? 'Holiday updated' : 'Holiday added'
  }

  useMobileChrome({
    title: 'Attendance automation',
    subtitle: 'Manage attendance policies',
    stickyFooter: (
      <button type="button" className="m3-btn m3-btn--primary" disabled={!dirty || settingsDisabled || stale || !p} onClick={() => void run(saveAll)}>
        {saving && <Spinner size={16} />}
        Save settings
      </button>
    ),
  })

  if (!a.siteReady) return <p role="status">Waiting for your company and site.</p>
  if (a.denied) return <p role="alert">Calendar access could not be verified. Check your permissions.</p>

  return (
    <>
      <SettingsSubpageBack />
      {(msg || err) && <div role={err ? 'alert' : 'status'} className="m3-toast"
        style={{ display: 'flex', alignItems: 'center', gap: 12, zIndex: 20 }}>
        <span>{err || msg}</span>
        <button type="button" aria-label="Dismiss message" className="m3-icon-btn"
          onClick={() => { setMsg(''); setErr('') }}>×</button>
      </div>}

      {stale && <div role="alert">
        Settings changed elsewhere. Review the latest values before saving.
        <button type="button" className="m3-btn m3-btn--tonal" onClick={() => {
          if (!window.confirm('Discard your draft and load the latest settings?')) return
          setDraftPolicy({})
          setExpected({})
          setDraftOffs(null)
          void a.reload()
        }}>Reload settings</button>
      </div>}
      {a.policyError && <div role="alert">
        Could not refresh attendance settings.
        <button type="button" onClick={() => void a.reload()}>Reload attendance settings</button>
      </div>}
      <M3Small>Attendance policy</M3Small>
      <M3Div className="m3-surface-card m3-policy-card" style={{ marginBottom: 14, padding: '4px 14px' }}>
        {!p && !a.policyError && <p role="status">Loading attendance policy...</p>}
        {p && POLICY_ROWS.map(row => (
          <M3Switch
            key={row.key}
            label={row.label}
            description={row.description}
            checked={Boolean(p[row.key])}
            disabled={disabled || !a.policyReady}
            onChange={next => changePolicy(row.key, next)}
          />
        ))}
        {p && <>
          <label className="m3-muted" htmlFor="android-rem-hour">Reminder hour (0–23)</label>
          <input id="android-rem-hour" type="number" min={0} max={23} value={p.attendance_reminder_hour ?? 18}
            disabled={disabled || !a.policyReady}
            onChange={e => {
              const n = Number(e.target.value)
              if (Number.isInteger(n) && n >= 0 && n <= 23) changePolicy('attendance_reminder_hour', n)
            }} />
          <label className="m3-muted" htmlFor="android-lookback">Missing lookback days</label>
          <input id="android-lookback" type="number" min={1} max={62} value={p.missing_lookback_days ?? 7}
            disabled={disabled || !a.policyReady}
            onChange={e => {
              const n = Number(e.target.value)
              if (Number.isInteger(n) && n >= 1 && n <= 62) changePolicy('missing_lookback_days', n)
            }} />
          <label className="m3-muted" htmlFor="android-region">Holiday region</label>
          <input id="android-region" value={p.holiday_region_code ?? ''} placeholder="IN-MH"
            disabled={disabled || !a.policyReady}
            onChange={e => changePolicy('holiday_region_code', e.target.value.trim() || null)} />
        </>}
      </M3Div>

      <M3Small>Weekly offs</M3Small>
      <M3Div className="m3-surface-card" style={{ marginBottom: 14 }}>
        <M3Muted style={{ marginBottom: 10, display: 'block' }}>Select your company’s non-working days.</M3Muted>
        {a.legacyOffs && <M3Muted>Saving weekly offs requires a server update. Undo weekday edits to save policy alone.</M3Muted>}
        {a.offsLoading && <p role="status">Loading weekly offs...</p>}
        {(a.offsAvailable || offsDirty) && <>
          <M3WeekdayStrip
            selected={offs}
            labels={a.WEEKDAY_LABELS}
            disabled={disabled || !a.offsReady}
            onToggle={changeOffs}
          />
          <M3Muted style={{ marginTop: 10, display: 'block' }}>
            {offs.length} weekly off day{offs.length === 1 ? '' : 's'} selected
          </M3Muted>
        </>}
      </M3Div>

      <M3Small>Company holidays</M3Small>
      <M3Div className="m3-surface-card" style={{ marginBottom: 14, display: 'grid', gap: 8 }}>
        <input type="date" value={holidayDate} disabled={saving || !a.canEdit || (!!edit && !editing)}
          onChange={e => { setHolidayDate(e.target.value); setMsg(''); setErr('') }} className="m3-select" aria-label="Holiday date" />
        <div className="m3-input-row">
          <input value={holidayName} maxLength={120} disabled={saving || !a.canEdit || (!!edit && !editing)}
            onChange={e => setHolidayName(e.target.value)} placeholder="Holiday name" aria-label="Holiday name" />
        </div>
        <select className="m3-select" aria-label="Holiday kind" value={holidayKind}
          disabled={saving || !a.canEdit || !!editing}
          onChange={e => setHolidayKind(e.target.value)}>
          <option value="national">Official public holiday</option>
          <option value="state">Optional regional holiday</option>
          <option value="festival">Company festival</option>
          <option value="custom">Company-specific holiday</option>
        </select>
        <input className="m3-select" aria-label="Holiday region" value={regionCode} placeholder="IN-MH"
          disabled={saving || !a.canEdit || !!editing}
          onChange={e => setRegionCode(e.target.value.toUpperCase())} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <input type="checkbox" checked={siteOnly} disabled={!a.activeWarehouseId || !!editing || saving}
            onChange={e => setSiteOnly(e.target.checked)} />
          Apply only to the selected site
        </label>
        {edit && !editing && <p role="alert">Site changed. Cancel this edit or return to the original site.</p>}
        {duplicate && <p role="alert">This date already has a holiday for the same site and region. Edit the matching row below.</p>}
        <button type="button" className="m3-btn m3-btn--tonal"
          disabled={disabled || (!!edit && !editing) || !holidayReady || duplicate || !!unchanged}
          onClick={() => void run(saveHoliday)}>
          {edit ? 'Save holiday' : 'Add holiday'}
        </button>
        {edit && <button type="button" className="m3-btn m3-btn--ghost" disabled={saving} onClick={resetHoliday}>Cancel edit</button>}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button type="button" className="m3-icon-btn" aria-label="Previous holiday year"
            disabled={saving || !!edit || year <= 1000} onClick={() => setYear(year - 1)}>‹</button>
          <label>Holidays for <input type="text" inputMode="numeric" aria-label="Holiday list year"
            className="m3-select" style={{ width: 86 }} maxLength={4} value={yearInput}
            disabled={saving || !!edit}
            onChange={event => {
              const value = event.target.value.replace(/\D/g, '')
              setYearInput(value)
              if (value.length === 4 && Number(value) >= 1000) setYear(Number(value))
            }}
            onBlur={() => setYearInput(String(year))} /></label>
          <button type="button" className="m3-icon-btn" aria-label="Next holiday year"
            disabled={saving || !!edit || year >= 9999} onClick={() => setYear(year + 1)}>›</button>
        </div>
        {validDate && formYear !== year && <button type="button" className="m3-btn m3-btn--ghost" disabled={saving || !!edit}
          onClick={() => setYear(formYear)}>View {formYear} holidays</button>}
        {a.holidaysRefreshing && <p role="status">Refreshing holidays...</p>}
        {a.holidaysLoading && <p role="status">Loading holidays...</p>}
        {a.holidaysError && <div role="alert">
          {a.holidays.length ? 'Showing last loaded holidays. Refresh failed.' : 'Could not load holidays.'}
          <button type="button" onClick={() => void a.retryHolidays()}>Retry loading holidays</button>
        </div>}
        {a.holidaysReady && !a.holidaysRefreshing && !a.holidays.length && <M3Muted>No holidays for this year</M3Muted>}
        {a.holidays.map(h => (
          <div key={h.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <span style={{ flex: '1 1 140px' }}>{h.holiday_date} · {h.name} · {holidayKindLabel(h.kind)}
              {h.warehouse_id ? ' · Site' : ' · Company'}{h.region_code && ' · ' + h.region_code}{!h.is_active && ' · Inactive'}
            </span>
            <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto' }} disabled={disabled || !a.holidaysReady || a.holidaysRefreshing || !!edit}
              onClick={() => { setEditing({ holiday: h, site: a.activeWarehouseId }); setHolidayName(h.name); setHolidayDate(h.holiday_date); setHolidayKind(h.kind); setRegionCode(h.region_code ?? ''); setSiteOnly(!!h.warehouse_id); setErr(''); setMsg('') }}>Edit</button>
            <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto' }} disabled={disabled || !a.holidaysReady || a.holidaysRefreshing || !!edit}
              onClick={() => {
                if (window.confirm(`Remove ${h.name} on ${h.holiday_date}?`)) void run(async () => {
                  await a.deleteHoliday.mutateAsync(h.id)
                  return 'Holiday removed'
                })
              }}>Remove</button>
          </div>
        ))}
        <button type="button" className="m3-btn m3-btn--ghost" disabled={saving}
          onClick={() => void a.downloadHolidayTemplate().catch((error: Error) => setErr(automationError(error)))}>
          Download import template
        </button>
        <label className="m3-btn m3-btn--ghost">
          Import holidays
          <input type="file" accept=".csv,text/csv" hidden disabled={!a.canEdit || saving} onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            void file.text().then(async text => {
              const rows = parseHolidayCsv(text)
              const result = await a.importHolidays.mutateAsync(rows)
              setYear(Number(rows[0]?.holiday_date.slice(0, 4)) || year)
              return `Imported ${result.created} holiday${result.created === 1 ? '' : 's'}`
            }).then(setMsg).catch((error: Error) => setErr(automationError(error)))
          }} />
        </label>
        <M3Muted>Holidays stay company-specific. Official, regional, and company rows are stored separately. Nothing is added unless you create or import it.</M3Muted>
      </M3Div>

      <AttendanceNotifications />
      <M3Small>Actions</M3Small>
      <M3Div className="m3-surface-card" style={{ display: 'grid', gap: 8 }}>
        {dirty && <M3Muted>Save settings before running actions.</M3Muted>}
        <M3Muted>Auto-mark fills blank weekly offs and holidays at this site. Existing marks, approved requests and finalized payroll are protected.</M3Muted>
        <button type="button" className="m3-btn m3-btn--tonal" disabled={saving || dirty || !a.settingsReady || !a.canRun}
          onClick={() => void run(async () => {
            const result = await a.autoMark.mutateAsync()
            return result.skipped_policy ? 'No automatic mark applies today.' : `${result.marked} marked · ${result.skipped_existing ?? 0} already marked · ${result.skipped_protected ?? 0} protected`
          })}>Auto-mark today</button>
        <M3Muted>Reminders check working-day gaps. Scheduled runs use the company time zone at {p?.attendance_reminder_hour ?? 18}:00 when the scheduler is active.</M3Muted>
        <button type="button" className="m3-btn m3-btn--tonal" disabled={saving || dirty || !a.settingsReady || !a.canRun || !p?.attendance_reminder_enabled}
          onClick={() => void run(async () => {
            const result = await a.runReminders.mutateAsync()
            return `${result.notifications} reminders recorded · ${result.missing_count} gaps${result.push ? ` · ${result.push.sent} push requests accepted, ${result.push.failed} failed, ${result.push.skipped} skipped` : ''}`
          })}>Run reminders</button>
        {a.canRun && (a.missingError ? <button type="button" onClick={() => void a.refetchMissing()}>Retry missing attendance</button> :
          <M3Muted>{a.missingRange ? `${a.missing.length} missing in lookback` : 'Loading missing attendance...'}</M3Muted>)}
      </M3Div>
    </>
  )
}
