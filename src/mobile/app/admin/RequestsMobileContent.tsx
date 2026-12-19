import { formatDateRange } from '../../../lib/format'
import { empLabel, useAdminRequests } from '../../../pages/admin/requests/useAdminRequests'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

export function RequestsMobileContent() {
  const r = useAdminRequests()
  useMobileChrome({ title: 'Requests', subtitle: `${r.warehouseLabel} · leave · OT · corrections` })

  if (r.isLoading) return <MobileListSkeleton />
  if (r.error) return <MobileErrorBlock message={(r.error as Error).message} onRetry={() => void r.refetch()} />

  return (
    <>
      <div role="tablist" aria-label="Request status" style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {(['pending', 'approved', 'rejected'] as const).map(s => (
          <button
            key={s}
            type="button"
            className={`m3-btn m3-btn--tonal${r.filter === s ? ' is-active' : ''}`}
            style={{ flex: 1, textTransform: 'capitalize' }}
            onClick={() => r.setFilter(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {r.msg && <p className="m3-field-hint" style={{ marginBottom: 8 }}>{r.msg}</p>}
      <M3List>
        {r.requests.length === 0 && (
          <div className="m3-empty">No {r.filter} requests in this workspace.</div>
        )}
        {r.requests.map(row => {
          const emp = empLabel(row)
          return (
            <M3Div key={row.id} className="m3-surface-card" style={{ marginBottom: 10, padding: 12 }}>
              <M3Row justify="space-between" gap={8}>
                <M3Block style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{emp.name}</div>
                  <M3Muted>{emp.code} · {row.request_type.replace(/_/g, ' ')}</M3Muted>
                </M3Block>
                <span className="m3-chip m3-chip--muted">{row.status}</span>
              </M3Row>
              <M3Muted style={{ marginTop: 6 }}>{formatDateRange(row.date_from, row.date_to)}</M3Muted>
              {row.reason && <p style={{ margin: '8px 0 0', fontSize: 'var(--m3-caption)' }}>{row.reason}</p>}
              {r.filter === 'pending' && (
                <M3Row gap={8} style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="m3-btn m3-btn--primary"
                    style={{ flex: 1 }}
                    disabled={r.reviewMut.isPending}
                    onClick={() => r.reviewMut.mutate({ id: row.id, status: 'approved' })}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="m3-btn m3-btn--tonal"
                    style={{ flex: 1 }}
                    disabled={r.reviewMut.isPending}
                    onClick={() => r.reviewMut.mutate({ id: row.id, status: 'rejected' })}
                  >
                    Reject
                  </button>
                </M3Row>
              )}
            </M3Div>
          )
        })}
      </M3List>
    </>
  )
}