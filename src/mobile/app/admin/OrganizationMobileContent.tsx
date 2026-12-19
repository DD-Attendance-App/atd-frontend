import { useQuery } from '@tanstack/react-query'
import { Building2, Users } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { tenantQueryKey } from '../../../lib/tenant-query'
type Warehouse = { id: string; code: string; name: string; is_active: boolean }
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'

type Member = {
  id: string
  email: string
  display_name?: string | null
  role: string
}

export function OrganizationMobileContent() {
  const { admin, adminToken } = useAuth()
  useMobileChrome({ title: 'Company & sites', subtitle: 'Warehouses and team members' })

  const whQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'warehouses-org'),
    queryFn: () => apiGet<{ warehouses: Warehouse[]; setupRequired?: boolean }>(
      '/api/admin/warehouses',
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const memQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'team-members'),
    queryFn: () => apiGet<{ members: Member[]; setupRequired?: boolean }>(
      '/api/admin/team',
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  if (whQ.isLoading || memQ.isLoading) return <MobileLoadingBlock />
  if (whQ.error) return <MobileErrorBlock message={(whQ.error as Error).message} onRetry={() => void whQ.refetch()} />
  if (memQ.error) return <MobileErrorBlock message={(memQ.error as Error).message} onRetry={() => void memQ.refetch()} />

  const warehouses = whQ.data?.warehouses ?? []
  const members = memQ.data?.members ?? []

  return (
    <>
      {(whQ.data?.setupRequired || memQ.data?.setupRequired) && (
        <p className="m3-field-hint m3-field-hint--error" style={{ marginBottom: 12 }}>
          Workspace schema not fully migrated — some data may be unavailable.
        </p>
      )}
      <M3Small><Building2 size={14} style={{ verticalAlign: -2, marginRight: 4 }} />Sites ({warehouses.length})</M3Small>
      <M3List style={{ marginBottom: 16 }}>
        {warehouses.map(w => (
          <M3Row key={w.id} gap={8}>
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{w.name}</div>
              <M3Muted>{w.code}{w.is_active === false ? ' · inactive' : ''}</M3Muted>
            </M3Block>
          </M3Row>
        ))}
      </M3List>
      <M3Small><Users size={14} style={{ verticalAlign: -2, marginRight: 4 }} />Team ({members.length})</M3Small>
      <M3List>
        {members.map(m => (
          <M3Row key={m.id} gap={8}>
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{m.display_name || m.email}</div>
              <M3Muted>{m.role} · {m.email}</M3Muted>
            </M3Block>
          </M3Row>
        ))}
      </M3List>
      <M3Muted style={{ marginTop: 16, lineHeight: 1.45 }}>
        Site and member management opens from desktop web today; mobile shows live workspace roster and sites.
      </M3Muted>
    </>
  )
}