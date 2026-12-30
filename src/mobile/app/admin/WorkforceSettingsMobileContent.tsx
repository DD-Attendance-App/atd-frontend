import { useState } from 'react'
import { useWorkforce } from '../../../pages/admin/settings/useWorkforce'
import { Spinner } from '../../../components/ui'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Div, M3Muted } from '../../components/ui-helpers'
import { M3Switch } from '../../ui/M3Switch'
import { MobileSettingsSkeleton } from '../shared/mobile-states'
import { SettingsSubpageBack } from '../shared/SettingsSubpageBack'

export function WorkforceSettingsMobileContent() {
  const w = useWorkforce()
  const [msg, setMsg] = useState('')
  const [shiftName, setShiftName] = useState('General')
  const [shiftStart, setShiftStart] = useState('09:00')
  const [shiftEnd, setShiftEnd] = useState('18:00')
  const [overnight, setOvernight] = useState(false)
  const [leaveLabel, setLeaveLabel] = useState('Casual leave')

  useMobileChrome({ title: 'Workforce management', subtitle: 'Shifts, leave, overtime' })

  if (w.policyLoading && !w.policy) return <MobileSettingsSkeleton />

  const enabled = Boolean(w.policy?.workforce_management_enabled)

  return (
    <>
      <SettingsSubpageBack />
      {msg && (
        <p className={`m3-field-hint${/fail|error/i.test(msg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`} style={{ marginBottom: 12 }}>{msg}</p>
      )}
      <M3Div className="m3-surface-card m3-policy-card" style={{ marginBottom: 12 }}>
        <M3Switch
          checked={enabled}
          onChange={v => w.enableMaster.mutate(v, {
            onSuccess: () => setMsg('Workforce toggle saved'),
            onError: (err: Error) => setMsg(err.message),
          })}
          label="Enable workforce management"
          description="Optional shifts, hours, leave balances and overtime. Attendance and payroll stay unchanged until you enable sub-features."
        />
      </M3Div>

      {!enabled && (
        <button
          type="button"
          className="m3-btn m3-btn--tonal"
          disabled={w.applySetup.isPending}
          onClick={() => w.applySetup.mutate(undefined, {
            onSuccess: () => setMsg('Suggested workforce setup applied (opt-in).'),
            onError: (err: Error) => setMsg(err.message),
          })}
        >
          {w.applySetup.isPending && <Spinner size={16} />} Apply guided setup
        </button>
      )}

      {enabled && w.policy && (
        <>
          <p className="m3-section-label">Policy</p>
          <M3Div className="m3-surface-card" style={{ marginBottom: 12, padding: 12 }}>
            <M3Muted>Active from {w.policy.effective_from ?? '—'}</M3Muted>
            <button
              type="button"
              className="m3-btn m3-btn--tonal"
              style={{ marginTop: 10 }}
              onClick={() => w.savePolicyVersion.mutate({
                effective_from: new Date().toISOString().slice(0, 10),
                shift_scheduling_enabled: true,
                work_hours_from_checkin_enabled: true,
                late_early_detection_enabled: true,
                leave_balance_enabled: true,
                overtime_workflow_enabled: true,
                default_late_grace_minutes: 10,
                default_early_grace_minutes: 10,
                missing_checkout_policy: 'flag_admin',
                overtime_payroll_mode: 'legacy_status',
              }, {
                onSuccess: () => setMsg('Policy version created'),
                onError: (err: Error) => setMsg(err.message),
              })}
            >
              Create policy version
            </button>
            {(w.versions ?? []).slice(0, 3).map(v => (
              <M3Muted key={String(v.id)} style={{ display: 'block', marginTop: 6 }}>
                {String(v.effective_from)} → {String(v.effective_to ?? 'open')}
              </M3Muted>
            ))}
          </M3Div>

          <p className="m3-section-label">Shifts</p>
          <div className="m3-field"><label htmlFor="wf-sn">Name</label>
            <input id="wf-sn" className="m3-input-row" value={shiftName} onChange={e => setShiftName(e.target.value)} /></div>
          <div className="m3-field"><label htmlFor="wf-ss">Start</label>
            <input id="wf-ss" className="m3-input-row" value={shiftStart} onChange={e => setShiftStart(e.target.value)} /></div>
          <div className="m3-field"><label htmlFor="wf-se">End</label>
            <input id="wf-se" className="m3-input-row" value={shiftEnd} onChange={e => setShiftEnd(e.target.value)} /></div>
          <M3Div className="m3-surface-card m3-policy-card" style={{ marginBottom: 12 }}>
            <M3Switch checked={overnight} onChange={setOvernight} label="Overnight" description="Shift crosses midnight" />
          </M3Div>
          <button
            type="button"
            className="m3-btn m3-btn--primary"
            style={{ marginBottom: 12 }}
            onClick={() => w.saveShift.mutate({
              name: shiftName,
              start_local: shiftStart.length === 5 ? `${shiftStart}:00` : shiftStart,
              end_local: shiftEnd.length === 5 ? `${shiftEnd}:00` : shiftEnd,
              crosses_midnight: overnight,
              expected_work_minutes: 480,
            }, {
              onSuccess: () => setMsg('Shift saved'),
              onError: (err: Error) => setMsg(err.message),
            })}
          >
            Add shift
          </button>
          {w.shifts.map(s => (
            <M3Div key={String(s.id)} className="m3-list-row">
              {String(s.name)} · {String(s.start_local)}–{String(s.end_local)}
              {s.crosses_midnight ? ' (overnight)' : ''}
            </M3Div>
          ))}
          {w.shifts[0] && (
            <button
              type="button"
              className="m3-btn m3-btn--tonal"
              style={{ margin: '8px 0 12px' }}
              onClick={() => w.saveAssignment.mutate({
                shift_template_id: String(w.shifts[0].id),
                scope: 'company',
                effective_from: new Date().toISOString().slice(0, 10),
              }, {
                onSuccess: () => setMsg('Company default shift assigned'),
                onError: (err: Error) => setMsg(err.message),
              })}
            >
              Set first shift as company default
            </button>
          )}

          <p className="m3-section-label">Leave types</p>
          <div className="m3-field"><label htmlFor="wf-lt">Label</label>
            <input id="wf-lt" className="m3-input-row" value={leaveLabel} onChange={e => setLeaveLabel(e.target.value)} /></div>
          <button
            type="button"
            className="m3-btn m3-btn--tonal"
            style={{ marginBottom: 12 }}
            onClick={() => w.saveLeaveType.mutate({
              code: leaveLabel.split(' ')[0].toUpperCase().slice(0, 6) || 'CL',
              label: leaveLabel,
              accrual_days_per_month: 1,
              annual_limit_days: 12,
            }, {
              onSuccess: () => setMsg('Leave type added'),
              onError: (err: Error) => setMsg(err.message),
            })}
          >
            Add leave type
          </button>
          {w.leaveTypes.map(lt => (
            <M3Div key={String(lt.id)} className="m3-list-row">{String(lt.label)} ({String(lt.code)})</M3Div>
          ))}

          <p className="m3-section-label">Overtime approvals</p>
          {w.overtimePending.length === 0 && <M3Div className="m3-empty">No pending overtime entries.</M3Div>}
          {w.overtimePending.map(e => (
            <M3Div key={String(e.id)} className="m3-surface-card" style={{ marginBottom: 8, padding: 12 }}>
              <div style={{ fontWeight: 700 }}>{String(e.work_date)} · {String(e.hours)}h</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} onClick={() => w.reviewOt.mutate({ id: String(e.id), status: 'approved' }, { onSuccess: () => setMsg('Approved') })}>Approve</button>
                <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={() => w.reviewOt.mutate({ id: String(e.id), status: 'rejected' }, { onSuccess: () => setMsg('Rejected') })}>Reject</button>
              </div>
            </M3Div>
          ))}
        </>
      )}
    </>
  )
}