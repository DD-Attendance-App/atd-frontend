import { useQuery } from '@tanstack/react-query'
import { Building2, PauseCircle, Shield, Users, UserSquare2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet } from '../../lib/api'

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformDashboardMobileContent } from '../../mobile/app/platform/PlatformDashboardMobileContent'

export function PlatformDashboardPage() {
  return <NativePageSwitch mobile={PlatformDashboardMobileContent} desktop={PlatformDashboardPageDesktop} />
}

function PlatformDashboardPageDesktop() {
  const { adminToken } = useAuth()
  const { data, isLoading, error } = useQuery({
    queryKey: ['platform', 'overview'],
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

  return (
    <PageStack variant="platform">
      <PageSticky>
        <PageHeader
          title={<> <Shield size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Overview</>}
          subtitle="Cross-tenant statistics and health"
        />
      </PageSticky>

      {isLoading && <LoadingState label="Loading platform overview…" />}
      {error && <Alert variant="danger">{error instanceof Error ? error.message : 'Failed to load'}</Alert>}

      {data && (
        <>
          {data.warnings.map(w => (
            <Alert key={w} variant="warn">{w}</Alert>
          ))}
          <div className="platform-stat-grid">
            {[
              { icon: Building2, val: data.companies, lbl: 'Companies' },
              { icon: Users, val: data.users, lbl: 'Admin users' },
              { icon: UserSquare2, val: data.employees, lbl: 'Employees' },
              { icon: Building2, val: data.activeCompanies, lbl: 'Active / trial' },
              { icon: PauseCircle, val: data.suspendedCompanies, lbl: 'Suspended' },
            ].map(s => (
              <div key={s.lbl} className="glass-card platform-stat">
                <s.icon size={20} />
                <div>
                  <div className="platform-stat__val">{s.val}</div>
                  <div className="platform-stat__lbl">{s.lbl}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="quick-links">
            <Link to="/platform/companies" className="btn btn--ghost">Companies</Link>
            <Link to="/platform/users" className="btn btn--ghost">Users</Link>
            <Link to="/platform/audit" className="btn btn--ghost">Audit logs</Link>
            <Link to="/admin" className="btn btn--primary">Open admin app</Link>
          </div>
        </>
      )}
    </PageStack>
  )
}