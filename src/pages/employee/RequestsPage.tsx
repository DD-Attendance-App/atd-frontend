import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { displayRequests } from '../../lib/request-status'
import { DateField } from '../../components/DateField'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../components/ui'
import { apiGet, apiPost } from '../../lib/api'
import { formatDateRange, todayISO } from '../../lib/format'

type EmpRequest = {
  id: string
  request_type: string
  date_from: string
  date_to?: string | null
  reason?: string
  status: string
}

const TYPE_STATUS: Record<string, string> = {
  leave: 'L',
  half_day: 'H',
  ot_claim: 'OT',
  correction: 'P',
  self_mark: 'P',
}

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { EmployeeRequestsMobileContent } from '../../mobile/app/employee/EmployeeRequestsMobileContent'

export function EmployeeRequestsPage() {
  return <NativePageSwitch mobile={EmployeeRequestsMobileContent} desktop={EmployeeRequestsPageDesktop} />
}

function EmployeeRequestsPageDesktop() {
  const { empToken } = useAuth()
  const qc = useQueryClient()
  const [form, setForm] = useState({
    request_type: 'leave',
    date_from: todayISO(),
    date_to: '',
    requested_status: 'L',
    leave_type_id: '',
    reason: '',
  })
  const [msg, setMsg] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['emp-requests'],
    queryFn: () => apiGet<{ requests: EmpRequest[] }>('/api/employee/requests', empToken!),
    select: displayRequests,
    enabled: !!empToken,
  })

  const wfQ = useQuery({
    queryKey: ['emp-workforce-today'],
    queryFn: () => apiGet<{
      enabled: boolean
      policy?: { leave_balance_enabled?: boolean }
      leave_types?: Array<{ id: string; label: string; code: string }>
      leave_balances?: Array<{ balance_days: number; leave_type_id: string }>
    }>('/api/employee/workforce/today', empToken!),
    enabled: !!empToken,
  })

  const createMut = useMutation({
    mutationFn: () => apiPost('/api/employee/requests', {
      request_type: form.request_type,
      date_from: form.date_from,
      date_to: form.date_to || null,
      requested_status: form.requested_status || TYPE_STATUS[form.request_type] || null,
      reason: form.reason || null,
      leave_type_id: form.leave_type_id || null,
    }, empToken!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emp-requests'] })
      qc.invalidateQueries({ queryKey: ['admin-requests'] })
      setForm(f => ({ ...f, reason: '', date_to: '' }))
      setMsg('Request submitted')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  return (
    <PageStack className="emp-page">
      <PageSticky>
        <PageHeader title="Requests" subtitle="Leave · OT · correction" />
      </PageSticky>

      {msg && <Alert variant={/fail|error/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>}

      <form
        className="panel glass-card"
        onSubmit={(e: FormEvent) => { e.preventDefault(); createMut.mutate() }}
      >
        <div className="panel__head">Raise request</div>
        <div className="panel__body" style={{ display: 'grid', gap: 12 }}>
          <div className="field">
            <label htmlFor="emp-req-type">Type</label>
            <select
              id="emp-req-type"
              value={form.request_type}
              onChange={e => {
                const request_type = e.target.value
                setForm(f => ({
                  ...f,
                  request_type,
                  requested_status: TYPE_STATUS[request_type] ?? f.requested_status,
                }))
              }}>
              <option value="leave">Leave</option>
              <option value="half_day">Half day</option>
              <option value="ot_claim">OT claim</option>
              <option value="correction">Correction</option>
            </select>
          </div>
          <DateField
            label="From date"
            value={form.date_from}
            onChange={iso => setForm(f => ({ ...f, date_from: iso }))}
            required
          />
          {form.request_type === 'leave' && (
            <DateField
              label="To date (optional)"
              value={form.date_to}
              onChange={iso => setForm(f => ({ ...f, date_to: iso }))}
            />
          )}
          {wfQ.data?.enabled && wfQ.data.policy?.leave_balance_enabled
            && ['leave', 'half_day'].includes(form.request_type)
            && (wfQ.data.leave_types?.length ?? 0) > 0 && (
            <div className="field">
              <label htmlFor="emp-leave-type">Leave type</label>
              <select
                id="emp-leave-type"
                value={form.leave_type_id}
                onChange={e => setForm(f => ({ ...f, leave_type_id: e.target.value }))}
                required
              >
                <option value="">Select…</option>
                {wfQ.data.leave_types!.map(lt => {
                  const bal = wfQ.data.leave_balances?.find(b => b.leave_type_id === lt.id)
                  return (
                    <option key={lt.id} value={lt.id}>
                      {lt.label} {bal != null ? `(${bal.balance_days}d)` : ''}
                    </option>
                  )
                })}
              </select>
            </div>
          )}
          {(form.request_type === 'correction' || form.request_type === 'ot_claim') && (
            <div className="field">
              <label htmlFor="emp-req-status">Mark as</label>
              <select
                id="emp-req-status"
                value={form.requested_status}
                onChange={e => setForm(f => ({ ...f, requested_status: e.target.value }))}>
                {['P', 'A', 'H', 'L', 'OT', '2P', '2OT', 'HD', 'WO'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="emp-req-reason">Reason</label>
            <textarea
              id="emp-req-reason"
              style={{ minHeight: 80, resize: 'vertical' }}
              placeholder="Optional note"
              value={form.reason}
              onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
            />
          </div>
          <button type="submit" className={`btn btn--primary${createMut.isPending ? ' is-loading' : ''}`}
            disabled={createMut.isPending}>
            {createMut.isPending && <Spinner size={14} />}
            {createMut.isPending ? 'Submitting…' : 'Submit request'}
          </button>
        </div>
      </form>

      {isLoading && <LoadingState label="Loading requests…" rows={3} />}

      <div style={{ display: 'grid', gap: 8 }}>
        {(data?.requests ?? []).map(r => (
          <div key={r.id} className="panel" style={{ padding: 'var(--row-pad)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 13 }}>{r.request_type.replace('_', ' ')}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {formatDateRange(r.date_from, r.date_to)}{r.reason ? ` · ${r.reason}` : ''}
              </div>
            </div>
            <span className={`badge ${
              r.status === 'approved' ? 'badge--ok'
                : r.status === 'rejected' ? 'badge--danger'
                  : 'badge--warn'
            }`}>
              {r.status}
            </span>
          </div>
        ))}
        {!isLoading && (data?.requests?.length ?? 0) === 0 && (
          <div className="panel empty">No requests yet</div>
        )}
      </div>
    </PageStack>
  )
}
