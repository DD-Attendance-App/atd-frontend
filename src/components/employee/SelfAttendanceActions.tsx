import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { apiFetch, apiGet, apiPost } from '../../lib/api'
import { employeeQueryKey } from '../../lib/tenant-query'
import { Spinner } from '../ui'

type PolicyRes = {
  policy: {
    self_attendance_enabled: boolean
    self_attendance_require_approval: boolean
    check_in_enabled: boolean
  }
  today: string
  today_status?: string | null
  review_status?: string | null
  pending?: boolean
  protected?: boolean
  day_kind: { kind: string }
  punch: { check_in_at?: string | null; check_out_at?: string | null } | null
}

export function SelfAttendanceActions({ compact = false, todayStatus }: { compact?: boolean; todayStatus?: string | null }) {
  const { empToken, employee } = useAuth()
  const qc = useQueryClient()

  const lock = useRef(false)
  const [message, setMessage] = useState('')
  const key = employeeQueryKey(employee?.id, 'att-policy', employee?.company_id, employee?.warehouse?.id)
  const read = ({ signal }: { signal: AbortSignal }) =>
    apiFetch<PolicyRes>('/api/employee/attendance/policy', { token: empToken!, signal, cache: 'no-store' })
  const q = useQuery({
    queryKey: key,
    queryFn: read,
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

  const action = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: async (name: 'self-mark' | 'check-in' | 'check-out') => {
      const date = q.data!.today
      let partial = false
      try {
        const receipt = await apiPost<{ self_mark?: { ok: boolean } }>(
          '/api/employee/attendance/' + name, { date, ...(name === 'self-mark' && { status: 'P' }) }, empToken!,
        )
        partial = receipt?.self_mark?.ok === false
      } finally {
        await qc.cancelQueries({ queryKey: key, exact: true })
        for (const resource of ['dashboard', 'attendance', 'requests', 'workforce-today']) {
          void qc.invalidateQueries({ queryKey: employeeQueryKey(employee?.id, resource) })
        }
        const latest = await qc.fetchQuery({ queryKey: key, queryFn: read, retry: false, staleTime: 0 })
        if (latest.today !== date) throw new Error('Date changed')
        const recorded = latest.today_status || latest.pending || latest.review_status === 'pending'
        if (name === 'check-in' && latest.punch?.check_in_at && (partial || !recorded)) {
          setMessage('Check-in recorded. Ask your administrator to verify attendance.')
        } else if (name === 'check-out' ? !latest.punch?.check_out_at : name === 'check-in' ? !latest.punch?.check_in_at : !recorded) {
          throw new Error('Attendance not confirmed')
        }
      }
    },
    onError: () => setMessage('Could not confirm this action. Review today’s status before retrying.'),
    onSettled: () => { lock.current = false },
  })
  const submit = (name: 'self-mark' | 'check-in' | 'check-out') => {
    if (lock.current || q.isFetching || q.isError) return
    lock.current = true
    setMessage('')
    action.mutate(name)
  }

  const state = q.data
  const p = state?.policy
  const punch = state?.punch
  const marked = state?.today_status ?? (state?.review_status === undefined ? todayStatus : null)
  const pending = state?.pending || state?.review_status === 'pending'
  const working = state?.day_kind.kind === 'working'
  const eligible = working && p?.self_attendance_enabled && !marked && !pending && !state?.protected && !punch?.check_in_at
  const canExit = p?.self_attendance_enabled && p.check_in_enabled && punch?.check_in_at && !punch.check_out_at
  const busy = action.isPending || q.isFetching || q.isError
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
    <div className={compact ? 'm3-surface-card' : 'panel glass-card'} style={{ marginBottom: 12 }}>
      <div className={compact ? 'm3-screen-h2' : 'panel__head'}>Today's attendance</div>
      {!state && !q.error && <p role="status">Checking attendance...</p>}
      {q.error && <button type="button" onClick={() => void q.refetch()}>Retry attendance status</button>}
      {state && !working && <p>{state.day_kind.kind === 'weekly_off' ? 'Weekly off' : 'Holiday'} · No mark required today.</p>}
      {marked && <p>Recorded: {marked}</p>}
      {pending && <p>Pending administrator approval.</p>}
      {state?.review_status === 'rejected' && !marked && !pending && <p>Previous request rejected.</p>}
      {working && !p?.self_attendance_enabled && <p>Self attendance is disabled. Contact your site administrator.</p>}
      {working && state?.protected && !marked && <p>Attendance is protected. Contact your site administrator.</p>}
      {shiftLine && <p className="text-muted" style={{ fontSize: 12, margin: '0 0 8px' }}>{shiftLine}</p>}
      {metricsLine && <p className="text-muted" style={{ fontSize: 12, margin: '0 0 8px' }}>{metricsLine}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {(eligible || canExit) && (
          <button type="button" className={compact ? 'm3-btn m3-btn--primary' : 'btn btn--primary'}
            disabled={busy} onClick={() => submit(canExit ? 'check-out' : p?.check_in_enabled ? 'check-in' : 'self-mark')}>
            {action.isPending && <Spinner size={14} />}
            {canExit ? 'Check out' : p?.check_in_enabled ? 'Check in' : 'Mark attendance'}
          </button>
        )}
        {punch?.check_in_at && (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            In {new Date(punch.check_in_at).toLocaleTimeString()}
            {punch.check_out_at ? ` · Out ${new Date(punch.check_out_at).toLocaleTimeString()}` : ''}
          </span>
        )}
      </div>
      {message && <p role="alert">{message}</p>}
    </div>
  )
}
