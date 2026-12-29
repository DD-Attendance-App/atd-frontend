import { useQuery } from '@tanstack/react-query'
import { adminScope, androidUi } from '../../../lib/android-ui'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

type Plan = { code: string; name: string; description?: string | null }

export function PlatformPlansMobileContent() {
  const { admin, adminToken } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'plans', ...(androidUi() ? [adminScope(admin)] : [])],
    queryFn: () => apiGet<{ plans: Plan[] }>('/api/platform/plans', adminToken!),
    enabled: !!adminToken,
  })

  useMobileChrome({ title: 'Plans', subtitle: 'Billing tiers (reference)' })

  if (isLoading) return <MobileListSkeleton />
  if (error) return <MobileErrorBlock message={error instanceof Error ? error.message : 'Failed'} onRetry={() => void refetch()} />

  return (
    <M3List>
      {(data?.plans ?? []).map(p => (
        <M3Row key={p.code} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <M3Block><strong>{p.name}</strong> <M3Muted>({p.code})</M3Muted></M3Block>
          {p.description && <M3Muted style={{ marginTop: 4 }}>{p.description}</M3Muted>}
        </M3Row>
      ))}
    </M3List>
  )
}
