import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { adminQueryKey } from '../../../lib/android-ui'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { Card, Choice, Notice, Section } from '../../ui/Android'
import { auditCategoryLabel, auditSummary } from '../../../lib/audit-labels'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'
import { SettingsSubpageBack } from '../shared/SettingsSubpageBack'

type Entry = {
  id: string
  category: string
  action: string
  actor_label: string | null
  created_at: string
  old_values?: Record<string, unknown> | null
  new_values?: Record<string, unknown> | null
}

const CATEGORIES = ['', 'attendance', 'payroll', 'employee', 'company_settings', 'bulk_import', 'salary_payment']

export function AuditLogMobileContent() {
  const { adminToken, admin } = useAuth()
  const [category, setCategory] = useState('')
  useMobileChrome({ title: 'Audit history', subtitle: 'Attendance, payroll and settings' })
  const q = useQuery({
    queryKey: adminQueryKey(admin, 'audit', category),
    queryFn: () => apiGet<{ entries: Entry[]; total: number }>(
      `/api/admin/audit-log?limit=80${category ? `&category=${category}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  if (q.isLoading) return <MobileLoadingBlock />
  if (q.error) return <MobileErrorBlock message={(q.error as Error).message} onRetry={() => void q.refetch()} />

  return (
    <>
      <SettingsSubpageBack />
      <Section title="Area">
        {CATEGORIES.map(value => (
          <Choice key={value || 'all'} active={category === value} onClick={() => setCategory(value)}>
            {value ? auditCategoryLabel(value) : 'All areas'}
          </Choice>
        ))}
      </Section>
      <Section title="Recent changes">
        {(q.data?.entries ?? []).map(entry => (
          <Card key={entry.id}>
            <strong>{auditSummary(entry)}</strong>
            <div>{new Date(entry.created_at).toLocaleString()} · {entry.actor_label ?? 'System'}</div>
          </Card>
        ))}
        {!q.data?.entries?.length && <Notice message="No activity recorded for this filter yet." />}
      </Section>
    </>
  )
}
