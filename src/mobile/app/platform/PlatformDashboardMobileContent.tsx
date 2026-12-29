import { useQuery } from '@tanstack/react-query'
import { Building2, PauseCircle, UserSquare2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminScope, androidUi } from '../../../lib/android-ui'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { M3Card, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileDashboardSkeleton } from '../shared/mobile-states'

export function PlatformDashboardMobileContent() {
  const { admin, adminToken } = useAuth()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'overview', ...(androidUi() ? [adminScope(admin)] : [])],
    queryFn: () => apiGet<{
      companies: number
      users: number
      employees: number
      activeCompanies: number
      suspendedCompanies: number
      warnings: string[]
    }>('/api/platform/overview', adminToken!),
    enabled: !!adminToken,
  })

  if (isLoading) return <MobileDashboardSkeleton />
  if (error) return <MobileErrorBlock message={error instanceof Error ? error.message : 'Failed to load'} onRetry={() => void refetch()} />

  return (
    <>
      {(data?.warnings ?? []).map(w => (
        <p key={w} className="m3-field-hint m3-field-hint--error" style={{ marginBottom: 8 }}>{w}</p>
      ))}
      <M3Row gap={8} wrap style={{ marginBottom: 12 }}>
        {[
          { icon: Building2, val: data?.companies ?? 0, lbl: 'Companies' },
          { icon: Users, val: data?.users ?? 0, lbl: 'Admins' },
          { icon: UserSquare2, val: data?.employees ?? 0, lbl: 'Employees' },
          { icon: Building2, val: data?.activeCompanies ?? 0, lbl: 'Active' },
          { icon: PauseCircle, val: data?.suspendedCompanies ?? 0, lbl: 'Suspended' },
        ].map(s => (
          <M3Card key={s.lbl} style={{ minWidth: '45%', flex: 1 }}>
            <s.icon size={18} color="var(--m3-primary)" />
            <M3Small>{s.lbl}</M3Small>
            <strong style={{ fontSize: '1.25rem' }}>{s.val}</strong>
          </M3Card>
        ))}
      </M3Row>
      <M3Row gap={8}>
        <Link to="/platform/companies" className="m3-btn m3-btn--tonal" style={{ flex: 1, textDecoration: 'none' }}>Companies</Link>
        <Link to="/platform/users" className="m3-btn m3-btn--tonal" style={{ flex: 1, textDecoration: 'none' }}>Users</Link>
      </M3Row>
      <Link to="/admin" className="m3-btn m3-btn--primary" style={{ marginTop: 10, textDecoration: 'none' }}>Open admin app</Link>
      <M3Muted style={{ marginTop: 12 }}>Platform tools require super-admin access.</M3Muted>
    </>
  )
}
