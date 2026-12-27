import { useState } from 'react'
import { useAttendanceAutomation } from '../../../pages/admin/settings/useAttendanceAutomation'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Muted, M3Small } from '../../components/ui-helpers'

export function AttendanceAutomationMobileContent() {
  useMobileChrome({ title: 'Attendance automation', subtitle: 'Self-mark · calendar · reminders' })
  const a = useAttendanceAutomation()
  const [holidayDate, setHolidayDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [holidayName, setHolidayName] = useState('')
  const [msg, setMsg] = useState('')
  const p = a.policy

  return (
    <>
      {msg && <div className="alert alert--ok" style={{ marginBottom: 10 }}>{msg}</div>}

      {p && (
        <div className="m3-surface-card" style={{ marginBottom: 12, display: 'grid', gap: 8 }}>
          <M3Small>Policy</M3Small>
          {([
            ['self_attendance_enabled', 'Self-attendance'],
            ['self_attendance_require_approval', 'Require approval'],
            ['check_in_enabled', 'Check-in / out'],
            ['auto_mark_weekly_offs', 'Auto WO'],
            ['auto_mark_holidays', 'Auto HD'],
            ['attendance_reminder_enabled', 'Reminders'],
          ] as const).map(([key, label]) => (
            <label key={key} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
              <input
                type="checkbox"
                checked={Boolean(p[key])}
                onChange={e => a.savePolicy.mutate({ [key]: e.target.checked }, {
                  onSuccess: () => setMsg('Saved'),
                  onError: (err: Error) => setMsg(err.message),
                })}
              />
              {label}
            </label>
          ))}
        </div>
      )}

      <div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Small>Weekly offs</M3Small>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {a.WEEKDAY_LABELS.map((label, weekday) => {
            const on = a.companyOffs.includes(weekday)
            return (
              <button
                key={label}
                type="button"
                className={`m3-btn ${on ? 'm3-btn--primary' : 'm3-btn--tonal'}`}
                style={{ minHeight: 40, padding: '0 10px' }}
                onClick={() => {
                  const next = on ? a.companyOffs.filter(d => d !== weekday) : [...a.companyOffs, weekday]
                  a.saveOffs.mutate(next, { onSuccess: () => setMsg('Weekly offs updated') })
                }}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="m3-surface-card" style={{ marginBottom: 12, display: 'grid', gap: 8 }}>
        <M3Small>Add holiday</M3Small>
        <input type="date" value={holidayDate} onChange={e => setHolidayDate(e.target.value)} className="m3-input" />
        <input value={holidayName} onChange={e => setHolidayName(e.target.value)} placeholder="Name" className="m3-input" />
        <button
          type="button"
          className="m3-btn m3-btn--primary"
          disabled={!holidayName.trim()}
          onClick={() => a.addHoliday.mutate(
            { holiday_date: holidayDate, name: holidayName.trim(), kind: 'custom' },
            { onSuccess: () => { setHolidayName(''); setMsg('Holiday added') } },
          )}
        >
          Add holiday
        </button>
        {a.holidays.slice(0, 8).map(h => (
          <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>{h.holiday_date} · {h.name}</span>
            <button type="button" className="m3-btn m3-btn--ghost" style={{ minHeight: 32 }} onClick={() => a.deleteHoliday.mutate(h.id)}>×</button>
          </div>
        ))}
      </div>

      <div className="m3-surface-card" style={{ display: 'grid', gap: 8 }}>
        <M3Small>Actions</M3Small>
        <button type="button" className="m3-btn m3-btn--primary" onClick={() => a.autoMark.mutate(undefined, { onSuccess: () => setMsg('Auto-mark done') })}>
          Auto-mark today
        </button>
        <button type="button" className="m3-btn m3-btn--tonal" onClick={() => a.runReminders.mutate(undefined, {
          onSuccess: (r: { notifications: number; missing_count: number }) => setMsg(`${r.notifications} reminders · ${r.missing_count} gaps`),
        })}>
          Run reminders
        </button>
        <M3Muted style={{ fontSize: 12 }}>{a.missing.length} missing in lookback</M3Muted>
      </div>
    </>
  )
}
