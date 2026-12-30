import { useRef, useState } from 'react'
import { SettingsBackLink } from '../../../components/settings/SettingsBackLink'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../../components/ui'
import { DateField } from '../../../components/DateField'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AttendanceAutomationMobileContent } from '../../../mobile/app/admin/AttendanceAutomationMobileContent'
import { automationError, holidayKindLabel, useAttendanceAutomation, type Holiday } from './useAttendanceAutomation'
import { parseHolidayCsv } from '../../../lib/csv'

export function AttendanceAutomationPage() {
  return <NativePageSwitch mobile={AttendanceAutomationMobileContent} desktop={AttendanceAutomationDesktop} />
}

function AttendanceAutomationDesktop() {
  const [holidayDate, setHolidayDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [year, setYear] = useState(() => new Date().getFullYear())
  const a = useAttendanceAutomation(year)
  const [draft, setDraft] = useState<{ days: number[]; base: number[] } | null>(null)
  const saving = useRef(false)
  const [holidayName, setHolidayName] = useState('')
  const [holidayKind, setHolidayKind] = useState<'national' | 'state' | 'festival' | 'custom'>('custom')
  const [regionCode, setRegionCode] = useState('')
  const [siteOnly, setSiteOnly] = useState(false)
  const [editing, setEditing] = useState<Holiday | null>(null)
  const [msg, setMsg] = useState('')

  if (a.policyLoading && !a.policy) return <LoadingState label="Loading automation…" rows={4} />
  const p = a.policy
  const days = draft?.days ?? a.companyOffs

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Attendance automation"
          subtitle="Self-mark · calendar · missing · reminders"
          actions={<SettingsBackLink to="/admin/settings" />}
        />
      </PageSticky>
      {msg && (
        <Alert variant={/fail|error/i.test(msg) ? 'danger' : 'ok'}>
          {msg}
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setMsg('')}>Dismiss</button>
        </Alert>
      )}

      {p && (
        <div className="panel glass-card">
          <div className="panel__head">Policy</div>
          <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
            {([
              ['self_attendance_enabled', 'Employee self-attendance'],
              ['self_attendance_require_approval', 'Self-attendance needs approval'],
              ['check_in_enabled', 'Check-in / check-out'],
              ['auto_mark_weekly_offs', 'Auto-mark weekly offs (WO)'],
              ['auto_mark_holidays', 'Auto-mark holidays (HD)'],
              ['attendance_reminder_enabled', 'Missing-attendance reminders'],
            ] as const).map(([key, label]) => (
              <label key={key} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={Boolean(p[key])}
                  onChange={e => {
                    a.savePolicy.mutate({ [key]: e.target.checked, expected: { [key]: p[key] } }, {
                      onSuccess: () => setMsg('Policy saved'),
                      onError: (err: Error) => setMsg(automationError(err)),
                    })
                  }}
                />
                {label}
              </label>
            ))}
            <div className="field">
              <label htmlFor="rem-hour">Reminder hour (0–23)</label>
              <input
                id="rem-hour"
                type="number"
                min={0}
                max={23}
                defaultValue={p.attendance_reminder_hour}
                onBlur={e => {
                  const n = Number(e.target.value)
                  if (!Number.isFinite(n)) return
                  a.savePolicy.mutate({ attendance_reminder_hour: n, expected: { attendance_reminder_hour: p.attendance_reminder_hour } }, {
                    onSuccess: () => setMsg('Reminder hour saved'),
                    onError: (err: Error) => setMsg(automationError(err)),
                  })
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
                defaultValue={p.missing_lookback_days}
                onBlur={e => {
                  const n = Number(e.target.value)
                  if (!Number.isFinite(n)) return
                  a.savePolicy.mutate({ missing_lookback_days: n, expected: { missing_lookback_days: p.missing_lookback_days } }, {
                    onSuccess: () => setMsg('Lookback saved'),
                    onError: (err: Error) => setMsg(automationError(err)),
                  })
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="region">Holiday region (state code, e.g. IN-MH)</label>
              <input
                id="region"
                defaultValue={p.holiday_region_code ?? ''}
                placeholder="IN-MH"
                onBlur={e => {
                  const v = e.target.value.trim() || null
                  a.savePolicy.mutate({ holiday_region_code: v, expected: { holiday_region_code: p.holiday_region_code ?? null } }, {
                    onSuccess: () => setMsg('Region saved'),
                    onError: (err: Error) => setMsg(automationError(err)),
                  })
                }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="panel glass-card">
        <div className="panel__head">Company weekly offs</div>
        <div className="panel__body" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {a.WEEKDAY_LABELS.map((label, weekday) => {
            const on = days.includes(weekday)
            return (
              <button
                key={label}
                type="button"
                disabled={a.busy || !a.settingsReady || !a.canEdit}
                className={`btn btn--sm ${on ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => {
                  const next = on ? days.filter(d => d !== weekday) : [...days, weekday].sort()
                  setDraft(next.join() === a.companyOffs.join() ? null : { days: next, base: draft?.base ?? a.companyOffs })
                }}
              >
                {label}
              </button>
            )
          })}
          {draft && <button type="button" className="btn btn--primary" disabled={a.busy || !a.settingsReady}
            onClick={async () => {
              if (saving.current) return
              saving.current = true
              try {
                await a.saveOffs.mutateAsync({ weekdays: draft.days, expected: draft.base })
                setDraft(null)
                setMsg('Weekly offs updated')
              } catch (err) {
                setMsg(automationError(err))
              } finally {
                saving.current = false
              }
            }}>Save weekly offs</button>}
          {draft && <button type="button" className="btn btn--ghost" disabled={a.busy}
            onClick={() => { setDraft(null); void a.reload() }}>Discard changes</button>}
        </div>
      </div>

      <div className="panel glass-card">
        <div className="panel__head">Holiday calendar</div>
        <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--ghost btn--sm" disabled={year <= 1000 || !!editing} onClick={() => setYear(year - 1)}>Previous year</button>
            <label htmlFor="hol-year">Year</label>
            <input id="hol-year" type="number" min={1000} max={9999} value={year} disabled={!!editing}
              onChange={e => { const next = Number(e.target.value); if (Number.isInteger(next) && next >= 1000 && next <= 9999) setYear(next) }}
              style={{ width: 88 }} />
            <button type="button" className="btn btn--ghost btn--sm" disabled={year >= 9999 || !!editing} onClick={() => setYear(year + 1)}>Next year</button>
          </div>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr 1fr 1fr auto', alignItems: 'end' }}>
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
                      onSuccess: () => { setHolidayName(''); setEditing(null); setMsg('Holiday updated'); setYear(Number(holidayDate.slice(0, 4))) },
                      onError: (err: Error) => setMsg(automationError(err)),
                    },
                  )
                  return
                }
                a.addHoliday.mutate(body, {
                  onSuccess: () => { setHolidayName(''); setMsg('Holiday added'); setYear(Number(holidayDate.slice(0, 4))) },
                  onError: (err: Error) => setMsg(automationError(err)),
                })
              }}
            >
              {a.addHoliday.isPending || a.editHoliday.isPending ? <Spinner size={14} /> : editing ? 'Save' : 'Add'}
            </button>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
            <input type="checkbox" checked={siteOnly} disabled={!a.activeWarehouseId || !!editing} onChange={e => setSiteOnly(e.target.checked)} />
            Apply only to the selected site
          </label>
          {editing && <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(null); setHolidayName('') }}>Cancel edit</button>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => void a.downloadHolidayTemplate().catch((err: Error) => setMsg(automationError(err)))}>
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
                    onSuccess: result => setMsg(`Imported ${result.created} holiday${result.created === 1 ? '' : 's'}${result.skipped.length ? ` · ${result.skipped.length} skipped` : ''}`),
                    onError: (err: Error) => setMsg(automationError(err)),
                  })
                }).catch((err: Error) => setMsg(automationError(err)))
              }} />
            </label>
          </div>
          <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
            Holidays stay company-specific. Official, regional, and company rows are stored separately. Active site holiday overrides company calendar. Auto-mark uses <strong>HD</strong> and never overwrites existing marks or finalized payroll. Nothing is added unless you create or import it.
          </p>
          <div style={{ display: 'grid', gap: 6 }}>
            {a.holidays.map(h => (
              <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}>
                <span>{h.holiday_date} · {h.name} · {holidayKindLabel(h.kind)}{h.warehouse_id ? ' · Site' : ' · Company'}{h.region_code ? ` · ${h.region_code}` : ''}{!h.is_active && ' · Inactive'}</span>
                <span style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn--ghost btn--sm" disabled={a.busy || !!editing} onClick={() => {
                    setEditing(h); setHolidayName(h.name); setHolidayDate(h.holiday_date)
                    setHolidayKind((['national', 'state', 'festival', 'custom'].includes(h.kind) ? h.kind : 'custom') as typeof holidayKind)
                    setRegionCode(h.region_code ?? ''); setSiteOnly(!!h.warehouse_id)
                  }}>Edit</button>
                  <button type="button" className="btn btn--ghost btn--sm" disabled={a.busy} onClick={() => a.deleteHoliday.mutate(h.id, { onError: err => setMsg(automationError(err)) })}>Remove</button>
                </span>
              </div>
            ))}
            {a.holidaysError && <button type="button" onClick={() => void a.retryHolidays()}>Retry loading holidays</button>}
            {a.holidaysReady && a.holidays.length === 0 && <p className="empty">No holidays for this year</p>}
          </div>
        </div>
      </div>

      <div className="panel glass-card">
        <div className="panel__head">Auto-mark & missing</div>
        <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--primary"
              disabled={a.busy || !!draft}
              onClick={() => a.autoMark.mutate(undefined, {
                onSuccess: r => setMsg(r.skipped_policy ? 'No automatic mark applies today' : `${r.marked} employees marked today`),
                onError: (err: Error) => setMsg(automationError(err)),
              })}
            >
              {a.autoMark.isPending ? 'Running…' : 'Auto-mark today (WO/HD)'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={a.busy || !!draft || !p?.attendance_reminder_enabled}
              onClick={() => a.runReminders.mutate(undefined, {
                onSuccess: (r: { notifications: number; missing_count: number; push?: { sent: number; failed: number; skipped: number } }) =>
                  setMsg(`Reminders: ${r.notifications} recorded · ${r.missing_count} gaps${r.push ? ` · ${r.push.sent} push accepted, ${r.push.failed} failed, ${r.push.skipped} skipped` : ''}`),
                onError: (err: Error) => setMsg(automationError(err)),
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
          <div style={{ maxHeight: 220, overflow: 'auto', display: 'grid', gap: 4 }}>
            {a.missing.slice(0, 40).map(m => (
              <div key={`${m.employee_id}-${m.date}`} style={{ fontSize: 12 }}>
                {m.date} · {m.emp_code} {m.name}
              </div>
            ))}
            {a.missingError && <button type="button" onClick={() => void a.refetchMissing()}>Retry missing attendance</button>}
            {a.missingRange && a.missing.length === 0 && <p className="empty">No missing working-day marks in lookback</p>}
          </div>
        </div>
      </div>
    </PageStack>
  )
}
