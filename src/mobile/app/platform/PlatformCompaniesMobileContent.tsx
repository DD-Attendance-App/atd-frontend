import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { adminScope, androidUi } from '../../../lib/android-ui'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet, apiPatch } from '../../../lib/api'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

type Company = {
  id: string
  name: string
  slug: string
  status: string
}

export function PlatformCompaniesMobileContent() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [filter, setFilter] = useState('')
  const [actionError, setActionError] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'companies', ...(androidUi() ? [adminScope(admin)] : [])],
    queryFn: () => apiGet<{ companies: Company[] }>('/api/platform/companies', adminToken!),
    enabled: !!adminToken,
  })

  const mutate = useMutation({
    mutationFn: (p: { id: string; status: 'active' | 'suspended' | 'trial' }) =>
      apiPatch(`/api/platform/companies/${p.id}`, { status: p.status }, adminToken!),
    onSuccess: () => {
      setActionError('')
      void qc.invalidateQueries({ queryKey: ['platform'] })
    },
    onError: (e: Error) => setActionError(e.message),
  })

  useMobileChrome({ title: 'Companies', subtitle: 'Tenants & suspension' })

  if (isLoading) return <MobileListSkeleton />
  if (error) return <MobileErrorBlock message={error instanceof Error ? error.message : 'Failed'} onRetry={() => void refetch()} />

  const rows = (data?.companies ?? []).filter(c => {
    const q = filter.trim().toLowerCase()
    if (!q) return true
    return c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
  })

  return (
    <>
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search name or slug" aria-label="Search companies" />
      </div>
      {actionError && <p className="m3-field-hint m3-field-hint--error">{actionError}</p>}
      <M3List>
        {rows.map(c => (
          <M3Div key={c.id} className="m3-surface-card" style={{ marginBottom: 10, padding: 12 }}>
            <M3Row justify="space-between" gap={8}>
              <M3Block style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{c.name}</div>
                <M3Muted>{c.slug}</M3Muted>
              </M3Block>
              <span className="m3-chip m3-chip--muted">{c.status}</span>
            </M3Row>
            <M3Row gap={8} style={{ marginTop: 10 }}>
              {c.status !== 'active' && (
                <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} disabled={mutate.isPending} onClick={() => mutate.mutate({ id: c.id, status: 'active' })}>Activate</button>
              )}
              {c.status !== 'suspended' && (
                <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} disabled={mutate.isPending} onClick={() => mutate.mutate({ id: c.id, status: 'suspended' })}>Suspend</button>
              )}
            </M3Row>
          </M3Div>
        ))}
      </M3List>
    </>
  )
}
