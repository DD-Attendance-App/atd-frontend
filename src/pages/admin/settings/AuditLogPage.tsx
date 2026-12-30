import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { adminQueryKey } from '../../../lib/android-ui'
import { SettingsBackLink } from '../../../components/settings/SettingsBackLink'
import { auditCategoryLabel, auditSummary } from '../../../lib/audit-labels'
import { LoadingState, PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AuditLogMobileContent } from '../../../mobile/app/admin/AuditLogMobileContent'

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
  return <NativePageSwitch mobile={AuditLogMobileContent} desktop={AuditLogPageDesktop} />
}

function AuditLogPageDesktop() {
  const { adminToken, admin } = useAuth()
  const [category, setCategory] = useState('')
  const q = useQuery({
    queryKey: adminQueryKey(admin, 'audit', category),
    queryFn: () => apiGet<{ entries: Entry[]; total: number }>(
      `/api/admin/audit-log?limit=80${category ? `&category=${category}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Audit history"
          subtitle="Who changed attendance, payroll, employees and settings"
          actions={<SettingsBackLink to="/admin/settings" />}
        />
      </PageSticky>
      <select value={category} onChange={e => setCategory(e.target.value)} className="select" style={{ maxWidth: 280 }} aria-label="Filter by area">
        <option value="">All areas</option>
        {['attendance', 'payroll', 'employee', 'company_settings', 'bulk_import', 'salary_payment'].map(c => (
          <option key={c} value={c}>{auditCategoryLabel(c)}</option>
        ))}
      </select>
      {q.isLoading ? <LoadingState label="Loading…" /> : (
        <div className="panel"><div className="panel__body" style={{ display: 'grid', gap: 8 }}>
          {(q.data?.entries ?? []).map(e => (
            <div key={e.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
              <div style={{ fontWeight: 600 }}>{auditSummary(e)}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {new Date(e.created_at).toLocaleString()} · {e.actor_label ?? 'System'}
                {' · '}{auditCategoryLabel(e.category)}
              </div>
            </div>
          ))}
          {!q.data?.entries?.length && <p style={{ color: 'var(--text-muted)' }}>No activity recorded for this filter yet.</p>}
        </div></div>
      )}
    </PageStack>
  )
}
