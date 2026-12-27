import { useState } from 'react'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../../components/ui'
import { DateField } from '../../../components/DateField'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AttendanceAutomationMobileContent } from '../../../mobile/app/admin/AttendanceAutomationMobileContent'
import { useAttendanceAutomation } from './useAttendanceAutomation'

export function AttendanceAutomationPage() {
  return <NativePageSwitch mobile={AttendanceAutomationMobileContent} desktop={AttendanceAutomationDesktop} />
}

function AttendanceAutomationDesktop() {
  const a = useAttendanceAutomation()
  const [holidayDate, setHolidayDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [holidayName, setHolidayName] = useState('')
  const [holidayKind, setHolidayKind] = useState<'national' | 'state' | 'festival' | 'custom'>('custom')
  const [regionCode, setRegionCode] = useState('')
  const [msg, setMsg] = useState('')

  if (a.policyLoading && !a.policy) return <LoadingState label="Loading automation…" rows={4} />
  const p = a.policy

  return (
    <PageStack>
      <PageSticky>
        <PageHeader title="Attendance automation" subtitle="Self-mark · calendar · missing · reminders" />
      </PageSticky>
      {msg && <Alert variant={/fail|error/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>}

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
                    a.savePolicy.mutate({ [key]: e.target.checked }, {
                      onSuccess: () => setMsg('Policy saved'),
                      onError: (err: Error) => setMsg(err.message),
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
                  a.savePolicy.mutate({ attendance_reminder_hour: n }, {
                    onSuccess: () => setMsg('Reminder hour saved'),
                    onError: (err: Error) => setMsg(err.message),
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
                  a.savePolicy.mutate({ missing_lookback_days: n }, {
                    onSuccess: () => setMsg('Lookback saved'),
                    onError: (err: Error) => setMsg(err.message),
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
                  a.savePolicy.mutate({ holiday_region_code: v }, {
                    onSuccess: () => setMsg('Region saved'),
                    onError: (err: Error) => setMsg(err.message),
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
            const on = a.companyOffs.includes(weekday)
            return (
              <button
                key={label}
                type="button"
                className={`btn btn--sm ${on ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => {
                  const next = on
                    ? a.companyOffs.filter(d => d !== weekday)
                    : [...a.companyOffs, weekday]
                  a.saveOffs.mutate(next, {
                    onSuccess: () => setMsg('Weekly offs updated'),
                    onError: (err: Error) => setMsg(err.message),
                  })
                }}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="panel glass-card">
        <div className="panel__head">Holiday calendar</div>
        <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: '1fr 1fr 1fr 1fr auto', alignItems: 'end' }}>
            <DateField label="Date" value={holidayDate} onChange={setHolidayDate} />
            <div className="field">
              <label htmlFor="hol-name">Name</label>
              <input id="hol-name" value={holidayName} onChange={e => setHolidayName(e.target.value)} placeholder="Holiday name" />
            </div>
            <div className="field">
              <label htmlFor="hol-kind">Kind</label>
              <select id="hol-kind" value={holidayKind} onChange={e => setHolidayKind(e.target.value as typeof holidayKind)}>
                <option value="national">National</option>
                <option value="state">State</option>
                <option value="festival">Festival</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="hol-region">Region</label>
              <input id="hol-region" value={regionCode} onChange={e => setRegionCode(e.target.value.toUpperCase())} placeholder="IN-MH" />
            </div>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!holidayName.trim() || a.addHoliday.isPending}
              onClick={() => {
                a.addHoliday.mutate(
                  {
                    holiday_date: holidayDate,
                    name: holidayName.trim(),
                    kind: holidayKind,
                    region_code: regionCode.trim() || null,
                    warehouse_id: null,
                  },
                  {
                    onSuccess: () => { setHolidayName(''); setMsg('Holiday added') },
                    onError: (err: Error) => setMsg(err.message),
                  },
                )
              }}
            >
              {a.addHoliday.isPending ? <Spinner size={14} /> : 'Add'}
            </button>
          </div>
          <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
            Active site holiday overrides company calendar. Auto-mark uses <strong>HD</strong> and never overwrites existing marks or finalized payroll.
          </p>
          <div style={{ display: 'grid', gap: 6 }}>
            {a.holidays.map(h => (
              <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}>
                <span>{h.holiday_date} · {h.name} · {h.kind}</span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => a.deleteHoliday.mutate(h.id)}>Remove</button>
              </div>
            ))}
            {a.holidays.length === 0 && <p className="empty">No holidays for this year</p>}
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
              disabled={a.autoMark.isPending}
              onClick={() => a.autoMark.mutate(undefined, {
                onSuccess: () => setMsg('Auto-mark ran for today'),
                onError: (err: Error) => setMsg(err.message),
              })}
            >
              {a.autoMark.isPending ? 'Running…' : 'Auto-mark today (WO/HD)'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={a.runReminders.isPending}
              onClick={() => a.runReminders.mutate(undefined, {
                onSuccess: (r: { notifications: number; missing_count: number }) =>
                  setMsg(`Reminders: ${r.notifications} sent · ${r.missing_count} gaps`),
                onError: (err: Error) => setMsg(err.message),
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
            {a.missing.length === 0 && <p className="empty">No missing working-day marks in lookback</p>}
          </div>
        </div>
      </div>
    </PageStack>
  )
}
