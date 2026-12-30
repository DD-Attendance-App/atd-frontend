import { useEffect, useRef, useState } from 'react'
import { CalendarDays, RotateCcw, Save } from 'lucide-react'
import { SettingsBackLink } from '../../../components/settings/SettingsBackLink'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../../components/ui'
import { DateField } from '../../../components/DateField'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AttendanceAutomationMobileContent } from '../../../mobile/app/admin/AttendanceAutomationMobileContent'
import {
  automationError, holidayKindLabel, useAttendanceAutomation,
  type AttendancePolicy, type Holiday,
} from './useAttendanceAutomation'
import { parseHolidayCsv } from '../../../lib/csv'

type ToggleKey = { [K in keyof AttendancePolicy]-?: AttendancePolicy[K] extends boolean ? K : never }[keyof AttendancePolicy]

const POLICY_ROWS: Array<{ key: ToggleKey; label: string; description: string }> = [
  { key: 'self_attendance_enabled', label: 'Employee self-attendance', description: 'Staff can mark their own attendance' },
  { key: 'self_attendance_require_approval', label: 'Self-attendance needs approval', description: 'Admin reviews employee marks before they count' },
  { key: 'check_in_enabled', label: 'Check-in / check-out', description: 'Record working hours on each mark' },
  { key: 'auto_mark_weekly_offs', label: 'Auto-mark weekly offs (WO)', description: 'Fill weekly-off days automatically' },
  { key: 'auto_mark_holidays', label: 'Auto-mark holidays (HD)', description: 'Fill company holidays automatically' },
  { key: 'attendance_reminder_enabled', label: 'Missing-attendance reminders', description: 'Notify when working-day marks are missing' },
]

export function AttendanceAutomationPage() {
  return <NativePageSwitch mobile={AttendanceAutomationMobileContent} desktop={AttendanceAutomationDesktop} />
}

function AttendanceAutomationDesktop() {
  const [holidayDate, setHolidayDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [year, setYear] = useState(() => new Date().getFullYear())
  const a = useAttendanceAutomation(year)
  const [holidayName, setHolidayName] = useState('')
  const [holidayKind, setHolidayKind] = useState<'national' | 'state' | 'festival' | 'custom'>('custom')
  const [regionCode, setRegionCode] = useState('')
  const [siteOnly, setSiteOnly] = useState(false)
  const [editing, setEditing] = useState<Holiday | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [flash, setFlash] = useState(false)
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
  const stale = (a.policyReady && (Object.keys(draftPolicy) as Array<keyof AttendancePolicy>).some(key =>
    expected[key] !== a.policy?.[key] && draftPolicy[key] !== a.policy?.[key]))
    || (a.offsReady && offsDirty && baseOffs.join() !== a.companyOffs.join() && offs.join() !== a.companyOffs.join())

  useEffect(() => {
    if (!msg && !err) return
    const t = window.setTimeout(() => { setMsg(''); setErr('') }, 4500)
    return () => window.clearTimeout(t)
  }, [msg, err])

  function showOk(text: string) {
    setErr('')
    setMsg(text)
    setFlash(true)
    window.setTimeout(() => setFlash(false), 700)
  }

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
      showOk(await action())
    } catch (error) {
      setErr(automationError(error))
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

  function discardDraft() {
    setDraftPolicy({})
    setExpected({})
    setDraftOffs(null)
    setMsg('')
    setErr('')
  }

  if (a.policyLoading && !a.policy) return <LoadingState label="Loading automation…" rows={4} />

  return (
    <PageStack className={`web-auto${dirty ? ' web-auto--dirty' : ''}`}>
      <PageSticky>
        <PageHeader
          title="Attendance automation"
          subtitle="Self-mark · calendar · missing · reminders"
          actions={<SettingsBackLink to="/admin/settings" />}
        />
      </PageSticky>

      {(msg || err) && (
        <Alert variant={err ? 'danger' : 'ok'} className={flash ? 'web-flash-pulse' : ''}>
          {err || msg}
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setMsg(''); setErr('') }}>Dismiss</button>
        </Alert>
      )}

      {stale && (
        <Alert variant="warn">
          Settings changed elsewhere. Review the latest values before saving.
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => {
            if (!window.confirm('Discard your draft and load the latest settings?')) return
            discardDraft()
            void a.reload()
          }}>Reload settings</button>
        </Alert>
      )}

      {p && (
        <div className="panel glass-card web-auto-card">
          <div className="panel__head">Policy</div>
          <div className="panel__body web-auto-policy">
            {POLICY_ROWS.map(row => (
              <label key={row.key} className="web-switch">
                <span>
                  <strong>{row.label}</strong>
                  <small>{row.description}</small>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(p[row.key])}
                  disabled={saving || !a.canEdit || !a.policyReady}
                  onChange={e => changePolicy(row.key, e.target.checked)}
                />
              </label>
            ))}
            <div className="web-auto-fields">
              <div className="field">
                <label htmlFor="rem-hour">Reminder hour (0–23)</label>
                <input
                  id="rem-hour"
                  type="number"
                  min={0}
                  max={23}
                  value={p.attendance_reminder_hour ?? 18}
                  disabled={saving || !a.canEdit || !a.policyReady}
                  onChange={e => {
                    const n = Number(e.target.value)
                    if (Number.isInteger(n) && n >= 0 && n <= 23) changePolicy('attendance_reminder_hour', n)
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="lookback">Missing lookback days</label>
                <input
                  id="lookback"
                  type="number"
                  min={1}
                  max={62}
                  value={p.missing_lookback_days ?? 7}
                  disabled={saving || !a.canEdit || !a.policyReady}
                  onChange={e => {
                    const n = Number(e.target.value)
                    if (Number.isInteger(n) && n >= 1 && n <= 62) changePolicy('missing_lookback_days', n)
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="region">Holiday region (state code)</label>
                <input
                  id="region"
                  value={p.holiday_region_code ?? ''}
                  placeholder="IN-MH"
                  disabled={saving || !a.canEdit || !a.policyReady}
                  onChange={e => changePolicy('holiday_region_code', e.target.value.trim() || null)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="panel glass-card web-auto-card">
        <div className="panel__head">Company weekly offs</div>
        <div className="panel__body">
          <p className="text-muted" style={{ margin: '0 0 10px', fontSize: 13 }}>Select non-working days. Nothing is saved until you press Save settings.</p>
          {a.legacyOffs && <p className="field-error">Saving weekly offs requires a server update. Undo weekday edits to save policy alone.</p>}
          <div className="web-weekdays">
            {a.WEEKDAY_LABELS.map((label, weekday) => {
              const on = offs.includes(weekday)
              return (
                <button
                  key={label}
                  type="button"
                  disabled={saving || !a.settingsReady || !a.canEdit}
                  className={`web-weekday ${on ? 'is-on' : ''}`}
                  onClick={() => changeOffs(weekday)}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="panel glass-card web-auto-card">
        <div className="panel__head">Holiday calendar</div>
        <div className="panel__body" style={{ display: 'grid', gap: 12 }}>
          <div className="web-auto-year">
            <button type="button" className="btn btn--ghost btn--sm" disabled={year <= 1000 || !!editing || saving} onClick={() => setYear(year - 1)}>Previous year</button>
            <label htmlFor="hol-year">Year</label>
            <input id="hol-year" type="number" min={1000} max={9999} value={year} disabled={!!editing || saving}
              onChange={e => { const next = Number(e.target.value); if (Number.isInteger(next) && next >= 1000 && next <= 9999) setYear(next) }}
            />
            <button type="button" className="btn btn--ghost btn--sm" disabled={year >= 9999 || !!editing || saving} onClick={() => setYear(year + 1)}>Next year</button>
          </div>
          <div className="web-hol-form">
            <DateField label="Date" value={holidayDate} onChange={setHolidayDate} />
            <div className="field">
              <label htmlFor="hol-name">Name</label>
              <input id="hol-name" value={holidayName} onChange={e => setHolidayName(e.target.value)} placeholder="Holiday name" />
            </div>
            <div className="field">
              <label htmlFor="hol-kind">Kind</label>
              <select id="hol-kind" value={holidayKind} onChange={e => setHolidayKind(e.target.value as typeof holidayKind)}>
                <option value="national">Official public holiday</option>
                <option value="state">Optional regional holiday</option>
                <option value="festival">Company festival</option>
                <option value="custom">Company-specific holiday</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="hol-region">Region</label>
              <input id="hol-region" value={regionCode} onChange={e => setRegionCode(e.target.value.toUpperCase())} placeholder="IN-MH" />
            </div>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!holidayName.trim() || !holidayDate || !a.holidaysReady || a.busy}
              onClick={() => {
                const body = {
                  holiday_date: holidayDate,
                  name: holidayName.trim(),
                  kind: holidayKind,
                  region_code: regionCode.trim() || null,
                  warehouse_id: siteOnly ? a.activeWarehouseId : null,
                }
                if (editing) {
                  a.editHoliday.mutate(
                    { original: editing, patch: { name: body.name, holiday_date: body.holiday_date } },
                    {
                      onSuccess: () => { setHolidayName(''); setEditing(null); showOk('Holiday updated'); setYear(Number(holidayDate.slice(0, 4))) },
                      onError: (error: Error) => setErr(automationError(error)),
                    },
                  )
                  return
                }
                a.addHoliday.mutate(body, {
                  onSuccess: () => { setHolidayName(''); showOk('Holiday added'); setYear(Number(holidayDate.slice(0, 4))) },
                  onError: (error: Error) => setErr(automationError(error)),
                })
              }}
            >
              {a.addHoliday.isPending || a.editHoliday.isPending ? <Spinner size={14} /> : editing ? 'Save holiday' : 'Add holiday'}
            </button>
          </div>
          <label className="web-inline-check">
            <input type="checkbox" checked={siteOnly} disabled={!a.activeWarehouseId || !!editing} onChange={e => setSiteOnly(e.target.checked)} />
            Apply only to the selected site
          </label>
          {editing && <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(null); setHolidayName('') }}>Cancel edit</button>}
          <div className="web-hol-tools">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => void a.downloadHolidayTemplate().catch((error: Error) => setErr(automationError(error)))}>
              Download import template
            </button>
            <label className="btn btn--ghost btn--sm">
              Import holidays
              <input type="file" accept=".csv,text/csv" hidden disabled={!a.canEdit || a.busy} onChange={event => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                void file.text().then(text => {
                  const rows = parseHolidayCsv(text).map(row => ({
                    ...row,
                    kind: row.kind as Holiday['kind'],
                  }))
                  a.importHolidays.mutate(rows, {
                    onSuccess: result => showOk(`Imported ${result.created} holiday${result.created === 1 ? '' : 's'}${result.skipped.length ? ` · ${result.skipped.length} skipped` : ''}`),
                    onError: (error: Error) => setErr(automationError(error)),
                  })
                }).catch((error: Error) => setErr(automationError(error)))
              }} />
            </label>
          </div>
          <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
            Holidays stay company-specific. Auto-mark uses <strong>HD</strong> and never overwrites existing marks or finalized payroll.
          </p>
          <div className="web-hol-list">
            {a.holidays.map(h => (
              <div key={h.id} className="web-hol-row">
                <div>
                  <strong>{h.name}</strong>
                  <span>{h.holiday_date} · {holidayKindLabel(h.kind)}{h.warehouse_id ? ' · Site' : ' · Company'}{h.region_code ? ` · ${h.region_code}` : ''}{!h.is_active && ' · Inactive'}</span>
                </div>
                <span className="web-hol-row__acts">
                  <button type="button" className="btn btn--ghost btn--sm" disabled={a.busy || !!editing} onClick={() => {
                    setEditing(h); setHolidayName(h.name); setHolidayDate(h.holiday_date)
                    setHolidayKind((['national', 'state', 'festival', 'custom'].includes(h.kind) ? h.kind : 'custom') as typeof holidayKind)
                    setRegionCode(h.region_code ?? ''); setSiteOnly(!!h.warehouse_id)
                  }}>Edit</button>
                  <button type="button" className="btn btn--ghost btn--sm" disabled={a.busy} onClick={() => a.deleteHoliday.mutate(h.id, { onError: error => setErr(automationError(error)) })}>Remove</button>
                </span>
              </div>
            ))}
            {a.holidaysError && <button type="button" onClick={() => void a.retryHolidays()}>Retry loading holidays</button>}
            {a.holidaysReady && a.holidays.length === 0 && <p className="empty">No holidays for this year</p>}
          </div>
        </div>
      </div>

      <div className="panel glass-card web-auto-card">
        <div className="panel__head">Auto-mark & missing</div>
        <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
          {dirty && <p className="text-muted" style={{ margin: 0, fontSize: 13 }}>Save settings before running actions.</p>}
          <div className="web-hol-tools">
            <button
              type="button"
              className="btn btn--primary"
              disabled={a.busy || dirty}
              onClick={() => a.autoMark.mutate(undefined, {
                onSuccess: r => showOk(r.skipped_policy ? 'No automatic mark applies today' : `${r.marked} employees marked today`),
                onError: (error: Error) => setErr(automationError(error)),
              })}
            >
              <CalendarDays size={14} />
              {a.autoMark.isPending ? 'Running…' : 'Auto-mark today (WO/HD)'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={a.busy || dirty || !p?.attendance_reminder_enabled}
              onClick={() => a.runReminders.mutate(undefined, {
                onSuccess: (r: { notifications: number; missing_count: number; push?: { sent: number; failed: number; skipped: number } }) =>
                  showOk(`Reminders: ${r.notifications} recorded · ${r.missing_count} gaps${r.push ? ` · ${r.push.sent} push accepted, ${r.push.failed} failed, ${r.push.skipped} skipped` : ''}`),
                onError: (error: Error) => setErr(automationError(error)),
              })}
            >
              Run reminders now
            </button>
          </div>
          {a.missingRange && (
            <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
              Gaps {a.missingRange.from} → {a.missingRange.to}: {a.missing.length}
            </p>
          )}
          <div className="web-missing">
            {a.missing.slice(0, 40).map(m => (
              <div key={`${m.employee_id}-${m.date}`}>{m.date} · {m.emp_code} {m.name}</div>
            ))}
            {a.missingError && <button type="button" onClick={() => void a.refetchMissing()}>Retry missing attendance</button>}
            {a.missingRange && a.missing.length === 0 && <p className="empty">No missing working-day marks in lookback</p>}
          </div>
        </div>
      </div>

      {dirty && (
        <div className="web-save-bar" role="region" aria-label="Unsaved settings">
          <span className="web-save-bar__hint">You have unsaved policy changes</span>
          <div className="web-save-bar__acts">
            <button type="button" className="btn btn--ghost" disabled={saving} onClick={discardDraft}>
              <RotateCcw size={14} /> Discard
            </button>
            <button
              type="button"
              className={`btn btn--primary${saving ? ' is-loading' : ''}`}
              disabled={saving || stale || !p || !a.settingsReady || !a.canEdit}
              onClick={() => void run(saveAll)}
            >
              {saving ? <Spinner size={14} /> : <Save size={14} />}
              Save settings
            </button>
          </div>
        </div>
      )}
    </PageStack>
  )
}
