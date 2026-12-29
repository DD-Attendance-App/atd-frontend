import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { androidUi } from '../../../lib/android-ui'
import { employeeQueryKey } from '../../../lib/tenant-query'
import { useAuth } from '../../../auth/AuthContext'
import { displayRequests } from '../../../lib/request-status'
import { Spinner } from '../../../components/ui'
import { apiGet, apiPost } from '../../../lib/api'
import { formatDateRange, todayISO } from '../../../lib/format'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Div, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

type EmpRequest = {
  id: string
  request_type: string
  date_from: string
  date_to?: string | null
  reason?: string
  status: string
}

const TYPE_STATUS: Record<string, string> = {
  leave: 'L', half_day: 'H', ot_claim: 'OT', correction: 'P',
}

export function EmployeeRequestsMobileContent() {
  const { empToken, employee } = useAuth()
  const qc = useQueryClient()
  const [form, setForm] = useState({
    request_type: 'leave',
    date_from: todayISO(),
    date_to: '',
    leave_type_id: '',
    reason: '',
  })
  const [msg, setMsg] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: androidUi() ? employeeQueryKey(employee?.id, 'requests') : ['emp-requests'],
    queryFn: () => apiGet<{ requests: EmpRequest[] }>('/api/employee/requests', empToken!),
    select: displayRequests,
    enabled: !!empToken && (!androidUi() || !!employee?.id),
  })

  const wfQ = useQuery({
    queryKey: androidUi() ? employeeQueryKey(employee?.id, 'workforce-today') : ['emp-workforce-today'],
    queryFn: () => apiGet<{
      enabled: boolean
      policy?: { leave_balance_enabled?: boolean }
      leave_types?: Array<{ id: string; label: string }>
      leave_balances?: Array<{ balance_days: number; leave_type_id: string }>
    }>('/api/employee/workforce/today', empToken!),
    enabled: !!empToken && (!androidUi() || !!employee?.id),
  })

  const createMut = useMutation({
    mutationFn: () => apiPost('/api/employee/requests', {
      request_type: form.request_type,
      date_from: form.date_from,
      date_to: form.date_to || null,
      requested_status: TYPE_STATUS[form.request_type] || null,
      reason: form.reason || null,
      leave_type_id: form.leave_type_id || null,
    }, empToken!),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: androidUi() ? employeeQueryKey(employee?.id, 'requests') : ['emp-requests'] })
      setForm(f => ({ ...f, reason: '', date_to: '' }))
      setMsg('Request submitted')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  useMobileChrome({ title: 'Requests', subtitle: 'Leave · half day · OT' })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    createMut.mutate()
  }

  if (isLoading) return <MobileListSkeleton />
  if (error && (!androidUi() || !data)) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />

  const requests = data?.requests ?? []

  return (
    <>
      <form onSubmit={onSubmit} className="m3-form-stack" style={{ marginBottom: 16 }}>
        <div className="m3-field">
          <label htmlFor="req-type">Type</label>
          <select id="req-type" className="m3-select" value={form.request_type} onChange={e => setForm(f => ({ ...f, request_type: e.target.value }))}>
            <option value="leave">Leave</option>
            <option value="half_day">Half day</option>
            <option value="ot_claim">OT claim</option>
            <option value="correction">Correction</option>
          </select>
        </div>
        {wfQ.data?.enabled && wfQ.data.policy?.leave_balance_enabled
          && ['leave', 'half_day'].includes(form.request_type)
          && (wfQ.data.leave_types?.length ?? 0) > 0 && (
          <div className="m3-field">
            <label htmlFor="req-leave-type">Leave type</label>
            <select
              id="req-leave-type"
              className="m3-select"
              value={form.leave_type_id}
              required
              onChange={e => setForm(f => ({ ...f, leave_type_id: e.target.value }))}
            >
              <option value="">Select…</option>
              {wfQ.data.leave_types!.map(lt => {
                const bal = wfQ.data.leave_balances?.find(b => b.leave_type_id === lt.id)
                return (
                  <option key={lt.id} value={lt.id}>
                    {lt.label}{bal != null ? ` (${bal.balance_days}d)` : ''}
                  </option>
                )
              })}
            </select>
          </div>
        )}
        <div className="m3-field">
          <label htmlFor="req-from">From date</label>
          <a className="m3-input-row" href={`#date-${form.date_from}`}>
            <input id="req-from" type="date" value={form.date_from} onChange={e => setForm(f => ({ ...f, date_from: e.target.value }))} />
          </a>
        </div>
        <div className="m3-field">
          <label htmlFor="req-to">To date (optional)</label>
          <div className="m3-input-row"><input id="req-to" type="date" value={form.date_to} onChange={e => setForm(f => ({ ...f, date_to: e.target.value }))} /></div>
        </div>
        <div className="m3-field">
          <label htmlFor="req-reason">Reason</label>
          <div className="m3-input-row"><input id="req-reason" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="Optional note" /></div>
        </div>
        {msg && <p className="m3-field-hint">{msg}</p>}
        <button type="submit" className="m3-btn m3-btn--primary" disabled={createMut.isPending}>
          {createMut.isPending && <Spinner size={16} />} Submit request
        </button>
      </form>
      <M3List>
        {requests.map(r => (
            <M3Div key={r.id} className="m3-surface-card" style={{ marginBottom: 10, padding: 12 }}>
            <M3Row justify="space-between">
              <strong style={{ textTransform: 'capitalize' }}>{r.request_type.replace(/_/g, ' ')}</strong>
              <span className="m3-chip m3-chip--muted">{r.status}</span>
            </M3Row>
            <M3Muted style={{ marginTop: 4 }}>{formatDateRange(r.date_from, r.date_to)}</M3Muted>
            {r.reason && <p style={{ margin: '6px 0 0', fontSize: 'var(--m3-caption)' }}>{r.reason}</p>}
          </M3Div>
        ))}
      </M3List>
    </>
  )
}
