import { useQuery } from '@tanstack/react-query'
import { Shield } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet } from '../../lib/api'

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformPermissionsMobileContent } from '../../mobile/app/platform/PlatformPermissionsMobileContent'

export function PlatformPermissionsPage() {
  return <NativePageSwitch mobile={PlatformPermissionsMobileContent} desktop={PlatformPermissionsPageDesktop} />
}

function PlatformPermissionsPageDesktop() {
  const { adminToken } = useAuth()
  const { data, isLoading, error } = useQuery({
    queryKey: ['platform', 'permissions'],
    queryFn: () =>
      apiGet<{ matrix: { capability: string; roles: string[] }[]; note: string }>(
        '/api/platform/permissions',
        adminToken!,
      ),
    enabled: !!adminToken,
  })

  return (
    <PageStack variant="platform">
      <PageSticky>
        <PageHeader
          title={<> <Shield size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Permissions</>}
          subtitle="High-level capability matrix (enforced server-side)"
        />
      </PageSticky>

      {isLoading && <LoadingState />}
      {error && <Alert variant="danger">{error instanceof Error ? error.message : 'Failed to load'}</Alert>}

      {data && (
        <>
          <div className="panel glass-card">
            <div className="panel__body table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>Roles</th>
                  </tr>
                </thead>
                <tbody>
                  {data.matrix.map(row => (
                    <tr key={row.capability}>
                      <td>{row.capability}</td>
                      <td>{row.roles.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-muted" style={{ fontSize: 12 }}>{data.note}</p>
        </>
      )}
    </PageStack>
  )
}