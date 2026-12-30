import { useState } from 'react'
import { SettingsBackLink } from '../../../components/settings/SettingsBackLink'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { useWorkforce } from './useWorkforce'

import { WorkforceSettingsMobileContent } from '../../../mobile/app/admin/WorkforceSettingsMobileContent'

export function WorkforceSettingsPage() {
  return <NativePageSwitch mobile={WorkforceSettingsMobileContent} desktop={WorkforceSettingsDesktop} />
}

export function WorkforceSettingsDesktop() {
  const w = useWorkforce()
  const [msg, setMsg] = useState('')
  const [shiftName, setShiftName] = useState('General')
  const [shiftStart, setShiftStart] = useState('09:00')
  const [shiftEnd, setShiftEnd] = useState('18:00')
  const [overnight, setOvernight] = useState(false)
  const [leaveLabel, setLeaveLabel] = useState('Casual leave')

  if (w.policyLoading && !w.policy) return <LoadingState label="Loading workforce…" rows={3} />

  const enabled = w.policy?.workforce_management_enabled

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Workforce management"
          subtitle="Optional shifts, hours, leave balances and overtime — off by default"
          actions={<SettingsBackLink to="/admin/settings" />}
        />
      </PageSticky>
      {msg && <Alert variant={/fail|error/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>}

      <div className="panel glass-card">
        <div className="panel__head">Enablement</div>
        <div className="panel__body">
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={Boolean(enabled)}
              onChange={e => w.enableMaster.mutate(e.target.checked, {
                onSuccess: () => setMsg('Workforce toggle saved'),
                onError: (err: Error) => setMsg(err.message),
              })}
            />
            Enable workforce management for this company
          </label>
          <p className="muted" style={{ marginTop: 8 }}>
            Existing attendance codes, manual marks and payroll divisors are unchanged until you turn on sub-features below.
          </p>
          {!enabled && (
            <button
              type="button"
              className="btn btn--secondary"
              style={{ marginTop: 12 }}
              onClick={() => w.applySetup.mutate(undefined, {
                onSuccess: () => setMsg('Suggested workforce setup applied (opt-in).'),
                onError: (err: Error) => setMsg(err.message),
              })}
            >
              Apply guided setup (day shift + CL/SL + policy)
            </button>
          )}
        </div>
      </div>

      {enabled && w.policy && (
        <>
          <div className="panel glass-card">
            <div className="panel__head">Policy version (effective dating)</div>
            <div className="panel__body" style={{ display: 'grid', gap: 8 }}>
              <p className="muted">
                Active from {w.policy.effective_from ?? '—'}. Add a new row with a future effective date to change grace or sub-features without rewriting history.
              </p>
              <button
                type="button"
                className="btn btn--primary"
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
                Create policy version (enable sub-features)
              </button>
              {(w.versions ?? []).slice(0, 3).map(v => (
                <div key={String(v.id)} className="muted">
                  {String(v.effective_from)} → {String(v.effective_to ?? 'open')}
                </div>
              ))}
            </div>
          </div>

          <div className="panel glass-card">
            <div className="panel__head">Shifts</div>
            <div className="panel__body" style={{ display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <input value={shiftName} onChange={e => setShiftName(e.target.value)} placeholder="Name" />
                <input value={shiftStart} onChange={e => setShiftStart(e.target.value)} placeholder="09:00" />
                <input value={shiftEnd} onChange={e => setShiftEnd(e.target.value)} placeholder="18:00" />
                <label><input type="checkbox" checked={overnight} onChange={e => setOvernight(e.target.checked)} /> Overnight</label>
                <button
                  type="button"
                  className="btn btn--secondary"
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
              </div>
              <ul>
                {w.shifts.map(s => (
                  <li key={String(s.id)}>
                    {String(s.name)} · {String(s.start_local)}–{String(s.end_local)}
                    {s.crosses_midnight ? ' (overnight)' : ''}
                  </li>
                ))}
              </ul>
              {w.shifts[0] && (
                <button
                  type="button"
                  className="btn btn--ghost"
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
            </div>
          </div>

          <div className="panel glass-card">
            <div className="panel__head">Leave types</div>
            <div className="panel__body" style={{ display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={leaveLabel} onChange={e => setLeaveLabel(e.target.value)} />
                <button
                  type="button"
                  className="btn btn--secondary"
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
              </div>
              <ul>
                {w.leaveTypes.map(lt => (
                  <li key={String(lt.id)}>{String(lt.label)} ({String(lt.code)})</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="panel glass-card">
            <div className="panel__head">Overtime approvals</div>
            <div className="panel__body">
              {w.overtimePending.length === 0 && <p className="muted">No pending overtime entries.</p>}
              {w.overtimePending.map(e => (
                <div key={String(e.id)} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                  <span>{String(e.work_date)} · {String(e.hours)}h</span>
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => w.reviewOt.mutate({ id: String(e.id), status: 'approved' }, { onSuccess: () => setMsg('Approved') })}>Approve</button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => w.reviewOt.mutate({ id: String(e.id), status: 'rejected' }, { onSuccess: () => setMsg('Rejected') })}>Reject</button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </PageStack>
  )
}