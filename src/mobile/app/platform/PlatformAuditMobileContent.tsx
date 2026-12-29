import { useQuery } from '@tanstack/react-query'
import { adminScope, androidUi } from '../../../lib/android-ui'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

type AuditRow = {
  id: string
  action: string
  actor_email?: string | null
  created_at: string
  meta?: Record<string, unknown> | null
}

export function PlatformAuditMobileContent() {
  const { admin, adminToken } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'audit', ...(androidUi() ? [adminScope(admin)] : [])],
    queryFn: () => apiGet<{ events: AuditRow[] }>('/api/platform/audit?limit=50', adminToken!),
    enabled: !!adminToken,
  })

  useMobileChrome({ title: 'Audit log', subtitle: 'Recent platform events' })

  if (isLoading) return <MobileListSkeleton />
  if (error) return <MobileErrorBlock message={error instanceof Error ? error.message : 'Failed'} onRetry={() => void refetch()} />

  return (
    <M3List>
      {(data?.events ?? []).map(ev => (
        <M3Row key={ev.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <strong>{ev.action}</strong>
          <M3Muted>{ev.actor_email ?? 'system'} · {new Date(ev.created_at).toLocaleString()}</M3Muted>
        </M3Row>
      ))}
    </M3List>
  )
}
