import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { LoadingState, PageHeader, PageStack, PageSticky } from '../../../components/ui'

type Entry = {
  id: string
  category: string
  action: string
  actor_label: string | null
  created_at: string
  old_values: Record<string, unknown> | null
  new_values: Record<string, unknown> | null
}

export function AuditLogPage() {
  const { adminToken, admin } = useAuth()
  const [category, setCategory] = useState('')
  const q = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'audit', category),
    queryFn: () => apiGet<{ entries: Entry[]; total: number }>(
      `/api/admin/audit-log?limit=80${category ? `&category=${category}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  return (
    <PageStack>
      <PageSticky>
        <PageHeader title="Audit history" subtitle="Tenant-scoped changes (sensitive fields redacted)" />
      </PageSticky>
      <select value={category} onChange={e => setCategory(e.target.value)} className="select" style={{ maxWidth: 240 }}>
        <option value="">All categories</option>
        {['attendance', 'payroll', 'employee', 'company_settings', 'bulk_import', 'salary_payment'].map(c => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      {q.isLoading ? <LoadingState label="Loading…" /> : (
        <div className="panel"><div className="panel__body" style={{ display: 'grid', gap: 8 }}>
          {(q.data?.entries ?? []).map(e => (
            <div key={e.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
              <div style={{ fontWeight: 600 }}>{e.category} · {e.action}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {new Date(e.created_at).toLocaleString()} · {e.actor_label ?? 'system'}
              </div>
            </div>
          ))}
          {!q.data?.entries?.length && <p style={{ color: 'var(--text-muted)' }}>No entries yet.</p>}
        </div></div>
      )}
    </PageStack>
  )
}