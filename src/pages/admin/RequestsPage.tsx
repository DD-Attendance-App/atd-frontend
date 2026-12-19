import { ClipboardList } from 'lucide-react'
import { Alert, EmptyState, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { formatDateRange } from '../../lib/format'
import { empLabel, useAdminRequests } from './requests/useAdminRequests'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { RequestsMobileContent } from '../../mobile/app/admin/RequestsMobileContent'

export function RequestsPage() {
  return <NativePageSwitch mobile={RequestsMobileContent} desktop={RequestsPageDesktop} />
}

function RequestsPageDesktop() {
  const {
    isLoading, error, filter, setFilter, msg, warehouseLabel, requests, reviewMut,
  } = useAdminRequests()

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

      {!isLoading && !error && requests.length === 0 && (
        <div className="glass-card">
          <EmptyState
            icon={ClipboardList}
            title="No requests"
            description={`No ${filter} requests for this warehouse.`}
          />
        </div>
      )}

      <div className="req-list stagger-children">
        {requests.map(r => {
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