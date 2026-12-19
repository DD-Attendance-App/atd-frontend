import { useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet } from '../../lib/api'

type AuditRow = {
  id: string
  company_id: string | null
  actor_user_id: string
  action: string
  resource_type: string | null
  resource_id: string | null
  metadata: Record<string, unknown>
  created_at: string
}

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformAuditMobileContent } from '../../mobile/app/platform/PlatformAuditMobileContent'

export function PlatformAuditPage() {
  return <NativePageSwitch mobile={PlatformAuditMobileContent} desktop={PlatformAuditPageDesktop} />
}

function PlatformAuditPageDesktop() {
  const { adminToken } = useAuth()
  const [companyId, setCompanyId] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'audit', companyId],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: '80' })
      if (companyId.trim()) qs.set('company_id', companyId.trim())
      return apiGet<{ logs: AuditRow[]; setupRequired?: boolean }>(
        `/api/platform/audit-logs?${qs}`,
        adminToken!,
      )
    },
    enabled: !!adminToken,
  })

  return (
    <PageStack variant="platform">
      <PageSticky>
        <PageHeader
          title={<> <ScrollText size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Audit logs</>}
          subtitle="Platform actions recorded when the audit table is available"
        />
      </PageSticky>

      {data?.setupRequired && (
        <Alert variant="warn">`audit_logs` table missing — sensitive platform writes fail closed until tenant migration.</Alert>
      )}

      <div className="panel glass-card">
        <div className="panel__head filter-row">
          <input
            className="filter-row__search"
            placeholder="Filter by company UUID (optional)…"
            value={companyId}
            onChange={e => setCompanyId(e.target.value)}
            aria-label="Company filter"
          />
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => refetch()}>Refresh</button>
        </div>
        <div className="panel__body table-scroll">
          {isLoading && <LoadingState />}
          {error && <Alert variant="danger">{error instanceof Error ? error.message : 'Failed to load'}</Alert>}
          {data && (
            <table className="data-table data-table--compact">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th className="hide-mobile">Resource</th>
                  <th className="hide-mobile">Company</th>
                </tr>
              </thead>
              <tbody>
                {data.logs.length === 0 && <tr><td colSpan={4} className="empty">No audit entries yet</td></tr>}
                {data.logs.map(row => (
                  <tr key={row.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 11 }}>
                      {new Date(row.created_at).toLocaleString()}
                    </td>
                    <td>
                      <code>{row.action}</code>
                      <div className="text-muted hide-desktop" style={{ fontSize: 10 }}>
                        {row.resource_type ?? '—'}
                      </div>
                    </td>
                    <td className="hide-mobile">
                      {row.resource_type ?? '—'}
                      {row.resource_id ? ` · ${row.resource_id.slice(0, 8)}…` : ''}
                    </td>
                    <td className="hide-mobile">
                      {row.company_id ? `${row.company_id.slice(0, 8)}…` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageStack>
  )
}