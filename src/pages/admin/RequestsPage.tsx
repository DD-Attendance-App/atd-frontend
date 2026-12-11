import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { LoadingState } from '../../components/ui'
import { apiGet, apiPatch } from '../../lib/api'
import { formatDateLong } from '../../lib/format'
import { invalidateAfterAttendance } from '../../lib/invalidate'
import { useWarehouse } from '../../lib/warehouse'

type RequestRow = {
  id: string
  request_type: string
  date_from: string
  reason?: string
  status: string
  employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
}

function empLabel(r: RequestRow) {
  const e = r.employees
  if (!e) return { name: 'Employee', code: '' }
  const one = Array.isArray(e) ? e[0] : e
  return { name: one?.name ?? 'Employee', code: one?.emp_code ?? '' }
}

export function RequestsPage() {
  const { adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [filter, setFilter] = useState('pending')

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-requests', filter, activeWarehouseId],
    queryFn: () => {
      const qs = new URLSearchParams({ status: filter })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<{ requests: RequestRow[] }>(`/api/admin/requests?${qs}`, adminToken!)
    },
    enabled: !!adminToken,
  })

  const [msg, setMsg] = useState('')
  const reviewMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      apiPatch<{ request: unknown; attendanceSync?: { applied: number; skipped: boolean; error?: string } }>(
        `/api/admin/requests/${id}`,
        { status },
        adminToken!,
      ),
    onSuccess: (res, vars) => {
      void invalidateAfterAttendance(qc)
      const sync = res.attendanceSync
      if (vars.status === 'approved' && sync?.error) {
        setMsg(`Request approved, but attendance sync issue: ${sync.error}`)
      } else if (vars.status === 'approved' && sync && sync.applied === 0 && !sync.skipped) {
        setMsg('Request approved, but no attendance rows were applied')
      } else {
        setMsg(vars.status === 'approved' ? 'Approved' : 'Rejected')
      }
    },
    onError: (e: Error) => setMsg(e.message),
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-head">
        <div>
          <h1>Requests</h1>
          <p>{warehouseLabel} · leave · half day · OT · corrections (approve marks attendance)</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['pending', 'approved', 'rejected'].map(s => (
          <button key={s} type="button" onClick={() => setFilter(s)}
            className={`btn btn--sm ${filter === s ? 'btn--primary' : 'btn--ghost'}`}
            style={{ textTransform: 'capitalize' }}>
            {s}
          </button>
        ))}
      </div>

      {msg && (
        <div className={`alert ${/fail|error|issue|not applied/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>
          {msg}
        </div>
      )}
      {isLoading && <LoadingState label="Loading requests…" rows={4} />}
      {error && <div className="alert alert--danger">{(error as Error).message}</div>}

      <div style={{ display: 'grid', gap: 10 }}>
        {(data?.requests ?? []).map(r => {
          const emp = empLabel(r)
          return (
            <div key={r.id} className="panel" style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <div>
                  <div style={{ fontWeight: 900 }}>{emp.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {emp.code} · {r.request_type} · {formatDateLong(r.date_from)}
                  </div>
                </div>
                <span className={`badge ${
                  r.status === 'approved' ? 'badge--ok'
                    : r.status === 'rejected' ? 'badge--danger' : 'badge--warn'
                }`}>{r.status}</span>
              </div>
              {r.reason && <p style={{ margin: '0 0 10px', fontSize: 13 }}>{r.reason}</p>}
              {r.status === 'pending' && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn--danger" style={{ flex: 1 }}
                    disabled={reviewMut.isPending}
                    onClick={() => reviewMut.mutate({ id: r.id, status: 'rejected' })}>
                    Reject
                  </button>
                  <button type="button" className="btn btn--primary" style={{ flex: 1 }}
                    disabled={reviewMut.isPending}
                    onClick={() => reviewMut.mutate({ id: r.id, status: 'approved' })}>
                    Approve
                  </button>
                </div>
              )}
            </div>
          )
        })}
        {!isLoading && (data?.requests?.length ?? 0) === 0 && (
          <div className="empty panel">No {filter} requests</div>
        )}
      </div>
    </div>
  )
}
