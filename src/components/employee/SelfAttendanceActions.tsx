import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { apiGet, apiPost } from '../../lib/api'
import { employeeQueryKey } from '../../lib/tenant-query'
import { Spinner } from '../ui'

type PolicyRes = {
  policy: {
    self_attendance_enabled: boolean
    self_attendance_require_approval: boolean
    check_in_enabled: boolean
  }
  today: string
  day_kind: { kind: string }
  punch: { check_in_at?: string | null; check_out_at?: string | null } | null
}

export function SelfAttendanceActions({ compact = false }: { compact?: boolean }) {
  const { empToken, employee } = useAuth()
  const qc = useQueryClient()

  const q = useQuery({
    queryKey: employeeQueryKey(employee?.id, 'att-policy'),
    queryFn: () => apiGet<PolicyRes>('/api/employee/attendance/policy', empToken!),
    enabled: !!empToken && !!employee?.id,
  })

  const wfQ = useQuery({
    queryKey: employeeQueryKey(employee?.id, 'workforce-today'),
    queryFn: () => apiGet<{
      enabled: boolean
      shift?: { name: string; start_local: string; end_local: string } | null
      punch?: { late_minutes?: number; early_leave_minutes?: number; work_minutes?: number } | null
      leave_balances?: Array<{ balance_days: number; leave_types?: { label: string } }>
    }>('/api/employee/workforce/today', empToken!),
    enabled: !!empToken && !!employee?.id,
  })

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: employeeQueryKey(employee?.id, 'att-policy') })
    void qc.invalidateQueries({ queryKey: employeeQueryKey(employee?.id, 'dashboard') })
    void qc.invalidateQueries({ queryKey: employeeQueryKey(employee?.id, 'attendance') })
  }

  const selfMark = useMutation({
    mutationFn: () => apiPost('/api/employee/attendance/self-mark', { status: 'P' }, empToken!),
    onSuccess: invalidate,
  })
  const checkIn = useMutation({
    mutationFn: () => apiPost('/api/employee/attendance/check-in', {}, empToken!),
    onSuccess: invalidate,
  })
  const checkOut = useMutation({
    mutationFn: () => apiPost('/api/employee/attendance/check-out', {}, empToken!),
    onSuccess: invalidate,
  })

  const p = q.data?.policy
  if (!p || (!p.self_attendance_enabled && !p.check_in_enabled)) return null
  if (q.data?.day_kind?.kind && q.data.day_kind.kind !== 'working') {
    return (
      <p className="text-muted" style={{ fontSize: 12, margin: compact ? '8px 0' : undefined }}>
        Today is a {q.data.day_kind.kind.replace('_', ' ')} — self-mark not required.
      </p>
    )
  }

  const punch = q.data?.punch
  const msg = (selfMark.error || checkIn.error || checkOut.error) as Error | null
  const ok =
    (selfMark.isSuccess && 'Submitted')
    || (checkIn.isSuccess && 'Checked in')
    || (checkOut.isSuccess && 'Checked out')
    || ''

  const wf = wfQ.data
  const shiftLine = wf?.enabled && wf.shift
    ? `Shift: ${wf.shift.name} (${String(wf.shift.start_local).slice(0, 5)}–${String(wf.shift.end_local).slice(0, 5)})`
    : null
  const metricsLine = wf?.enabled && wf.punch && (wf.punch.late_minutes || wf.punch.work_minutes)
    ? [
        wf.punch.late_minutes ? `Late ${wf.punch.late_minutes}m` : null,
        wf.punch.work_minutes ? `Worked ${wf.punch.work_minutes}m` : null,
      ].filter(Boolean).join(' · ')
    : null

  return (
    <div className={compact ? undefined : 'panel glass-card'} style={{ padding: compact ? 0 : undefined, marginBottom: compact ? 12 : undefined }}>
      {!compact && <div className="panel__head">Today</div>}
      {shiftLine && <p className="text-muted" style={{ fontSize: 12, margin: '0 0 8px' }}>{shiftLine}</p>}
      {metricsLine && <p className="text-muted" style={{ fontSize: 12, margin: '0 0 8px' }}>{metricsLine}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {p.self_attendance_enabled && (
          <button
            type="button"
            className={compact ? 'm3-btn m3-btn--primary' : 'btn btn--primary'}
            disabled={selfMark.isPending}
            onClick={() => selfMark.mutate()}
          >
            {selfMark.isPending && <Spinner size={14} />}
            {p.self_attendance_require_approval ? 'Request present' : 'Mark present'}
          </button>
        )}
        {p.check_in_enabled && !punch?.check_in_at && (
          <button
            type="button"
            className={compact ? 'm3-btn m3-btn--tonal' : 'btn btn--ghost'}
            disabled={checkIn.isPending}
            onClick={() => checkIn.mutate()}
          >
            {checkIn.isPending && <Spinner size={14} />}
            Check in
          </button>
        )}
        {p.check_in_enabled && punch?.check_in_at && !punch.check_out_at && (
          <button
            type="button"
            className={compact ? 'm3-btn m3-btn--tonal' : 'btn btn--ghost'}
            disabled={checkOut.isPending}
            onClick={() => checkOut.mutate()}
          >
            {checkOut.isPending && <Spinner size={14} />}
            Check out
          </button>
        )}
        {punch?.check_in_at && (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            In {new Date(punch.check_in_at).toLocaleTimeString()}
            {punch.check_out_at ? ` · Out ${new Date(punch.check_out_at).toLocaleTimeString()}` : ''}
          </span>
        )}
      </div>
      {msg && <p style={{ color: 'var(--tint-danger-fg)', fontSize: 12, marginTop: 6 }}>{msg.message}</p>}
      {ok && <p style={{ color: 'var(--tint-success-fg)', fontSize: 12, marginTop: 6 }}>{ok}</p>}
    </div>
  )
}
