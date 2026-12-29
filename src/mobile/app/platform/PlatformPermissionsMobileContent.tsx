import { useQuery } from '@tanstack/react-query'
import { adminScope, androidUi } from '../../../lib/android-ui'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

export function PlatformPermissionsMobileContent() {
  const { admin, adminToken } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'permissions', ...(androidUi() ? [adminScope(admin)] : [])],
    queryFn: () =>
      apiGet<{ matrix: { capability: string; roles: string[] }[]; note: string }>(
        '/api/platform/permissions',
        adminToken!,
      ),
    enabled: !!adminToken,
  })

  useMobileChrome({ title: 'Permissions', subtitle: 'Server-enforced capabilities' })

  if (isLoading) return <MobileListSkeleton />
  if (error) return <MobileErrorBlock message={error instanceof Error ? error.message : 'Failed'} onRetry={() => void refetch()} />

  return (
    <>
      <M3List>
        {(data?.matrix ?? []).map(row => (
          <M3Row key={row.capability} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <strong>{row.capability}</strong>
            <M3Muted>{row.roles.join(', ')}</M3Muted>
          </M3Row>
        ))}
      </M3List>
      {data?.note && <M3Muted style={{ marginTop: 12 }}>{data.note}</M3Muted>}
    </>
  )
}
