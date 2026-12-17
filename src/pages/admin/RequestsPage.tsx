import { useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { Alert, EmptyState, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet, apiPatch } from '../../lib/api'
import { formatDateRange } from '../../lib/format'
import { invalidateAfterAttendance } from '../../lib/invalidate'
import { useWarehouse } from '../../lib/warehouse'
import { tenantQueryKey } from '../../lib/tenant-query'

type RequestRow = {
  id: string
  request_type: string
  date_from: string
  date_to?: string | null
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
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [filter, setFilter] = useState('pending')

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'admin-requests', filter, activeWarehouseId),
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
    <PageStack className="req-page">
      <PageSticky>
        <PageHeader
          title="Requests"
          subtitle={<>{warehouseLabel} · leave · half day · OT · corrections</>}
        />
      </PageSticky>

      <div className="filter-chips" role="tablist" aria-label="Request status">
        {['pending', 'approved', 'rejected'].map(s => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filter === s}
            onClick={() => setFilter(s)}
            className={`filter-chips__btn${filter === s ? ' is-active' : ''}`}
          >
            {s}
          </button>
        ))}
      </div>

      {msg && (
        <Alert variant={/fail|error|issue|not applied/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>
      )}
      {isLoading && <LoadingState label="Loading requests…" rows={4} />}
      {error && <Alert variant="danger">{(error as Error).message}</Alert>}

      {!isLoading && !error && (data?.requests ?? []).length === 0 && (
        <div className="glass-card">
          <EmptyState
            icon={ClipboardList}
            title="No requests"
            description={`No ${filter} requests for this warehouse.`}
          />
        </div>
      )}

      <div className="req-list stagger-children">
        {(data?.requests ?? []).map(r => {
          const emp = empLabel(r)
          return (
            <div key={r.id} className="req-card panel">
              <div className="req-card__head">
                <div>
                  <div className="req-card__name">{emp.name}</div>
                  <div className="req-card__meta">
                    {emp.code} · {r.request_type.replace(/_/g, ' ')}
                  </div>
                  <div className="req-card__dates">{formatDateRange(r.date_from, r.date_to)}</div>
                </div>
                <span className={`badge ${
                  r.status === 'approved' ? 'badge--ok'
                    : r.status === 'rejected' ? 'badge--danger' : 'badge--warn'
                }`}>{r.status}</span>
              </div>
              {r.reason && <p className="req-card__reason">{r.reason}</p>}
              {r.status === 'pending' && (
                <div className="req-card__actions">
                  <button type="button" className="btn btn--danger"
                    disabled={reviewMut.isPending}
                    onClick={() => reviewMut.mutate({ id: r.id, status: 'rejected' })}>
                    Reject
                  </button>
                  <button type="button" className="btn btn--primary"
                    disabled={reviewMut.isPending}
                    onClick={() => reviewMut.mutate({ id: r.id, status: 'approved' })}>
                    Approve
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </PageStack>
  )
}
