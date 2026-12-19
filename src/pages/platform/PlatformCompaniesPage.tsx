import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, PauseCircle, PlayCircle } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet, apiPatch } from '../../lib/api'

type Company = {
  id: string
  name: string
  slug: string
  status: string
  plan_code: string | null
  owner_user_id: string | null
  created_at: string
  updated_at: string
}

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformCompaniesMobileContent } from '../../mobile/app/platform/PlatformCompaniesMobileContent'

export function PlatformCompaniesPage() {
  return <NativePageSwitch mobile={PlatformCompaniesMobileContent} desktop={PlatformCompaniesPageDesktop} />
}

function PlatformCompaniesPageDesktop() {
  const { adminToken } = useAuth()
  const qc = useQueryClient()
  const [filter, setFilter] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['platform', 'companies'],
    queryFn: () => apiGet<{ companies: Company[]; setupRequired?: boolean }>('/api/platform/companies', adminToken!),
    enabled: !!adminToken,
  })

  const [actionError, setActionError] = useState('')

  const mutate = useMutation({
    mutationFn: (p: { id: string; status: 'active' | 'suspended' | 'trial' }) =>
      apiPatch<{ company: Company }>(`/api/platform/companies/${p.id}`, { status: p.status }, adminToken!),
    onSuccess: () => {
      setActionError('')
      qc.invalidateQueries({ queryKey: ['platform'] })
    },
    onError: (e: Error) => setActionError(e.message),
  })

  const rows = (data?.companies ?? []).filter(c => {
    const q = filter.trim().toLowerCase()
    if (!q) return true
    return c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
  })

  return (
    <PageStack variant="platform">
      <PageSticky>
        <PageHeader
          title={<> <Building2 size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Companies</>}
          subtitle="Manage tenant workspaces, suspension, and plan codes"
        />
      </PageSticky>

      {data?.setupRequired && (
        <Alert variant="warn">Tenant schema not migrated on this environment — company list is empty until v7 SQL is applied on a test project.</Alert>
      )}
      {actionError && <Alert variant="danger">{actionError}</Alert>}

      <div className="panel glass-card">
        <div className="panel__head filter-row">
          <input
            className="filter-row__search"
            placeholder="Search name or slug…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            aria-label="Search companies"
          />
        </div>
        <div className="panel__body table-scroll">
          {isLoading && <LoadingState />}
          {error && <Alert variant="danger">{error instanceof Error ? error.message : 'Failed to load'}</Alert>}
          {!isLoading && !error && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Status</th>
                  <th>Plan</th>
                  <th className="hide-mobile">Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={6} className="empty">No companies</td></tr>
                )}
                {rows.map(c => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      <div className="text-muted hide-desktop" style={{ fontSize: 11 }}>{c.slug}</div>
                    </td>
                    <td className="hide-mobile"><code>{c.slug}</code></td>
                    <td>
                      <span className={`pill pill--${c.status === 'suspended' ? 'danger' : c.status === 'trial' ? 'warn' : 'success'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>{c.plan_code ?? '—'}</td>
                    <td className="hide-mobile">{new Date(c.created_at).toLocaleDateString()}</td>
                    <td className="table-actions">
                      {c.status === 'suspended' ? (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          disabled={mutate.isPending}
                          onClick={() => mutate.mutate({ id: c.id, status: 'active' })}
                        >
                          <PlayCircle size={16} /> Reactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          disabled={mutate.isPending}
                          onClick={() => mutate.mutate({ id: c.id, status: 'suspended' })}
                        >
                          <PauseCircle size={16} /> Suspend
                        </button>
                      )}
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