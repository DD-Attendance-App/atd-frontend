import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ClipboardList, Search } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { adminQueryKey } from '../../../lib/android-ui'
import { SettingsBackLink } from '../../../components/settings/SettingsBackLink'
import { auditActionLabel, auditCategoryLabel, auditSummary } from '../../../lib/audit-labels'
import { EmptyState, LoadingState, PageHeader, PageStack, PageSticky } from '../../../components/ui'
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

const AREAS = ['attendance', 'payroll', 'employee', 'company_settings', 'bulk_import', 'salary_payment'] as const

function formatWhen(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  })
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function hasDetails(e: Entry) {
  return Boolean(
    (e.old_values && Object.keys(e.old_values).length) ||
    (e.new_values && Object.keys(e.new_values).length),
  )
}

export function AuditLogPage() {
  return <NativePageSwitch mobile={AuditLogMobileContent} desktop={AuditLogPageDesktop} />
}

function AuditLogPageDesktop() {
  const { adminToken, admin } = useAuth()
  const [category, setCategory] = useState('')
  const [qtext, setQtext] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const q = useQuery({
    queryKey: adminQueryKey(admin, 'audit', category),
    queryFn: () => apiGet<{ entries: Entry[]; total: number }>(
      `/api/admin/audit-log?limit=80${category ? `&category=${category}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const entries = useMemo(() => {
    const all = q.data?.entries ?? []
    const needle = qtext.trim().toLowerCase()
    if (!needle) return all
    return all.filter(e => {
      const blob = `${auditSummary(e)} ${e.actor_label ?? ''} ${e.action} ${e.category}`.toLowerCase()
      return blob.includes(needle)
    })
  }, [q.data?.entries, qtext])

  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>()
    for (const e of entries) {
      const key = formatDay(e.created_at)
      const list = map.get(key) ?? []
      list.push(e)
      map.set(key, list)
    }
    return [...map.entries()]
  }, [entries])

  return (
    <PageStack className="web-audit">
      <PageSticky>
        <PageHeader
          title="Audit history"
          subtitle="Who changed attendance, payroll, employees and settings"
          actions={<SettingsBackLink to="/admin/settings" />}
        />
      </PageSticky>

      <div className="web-audit-toolbar">
        <div className="web-audit-chips" role="tablist" aria-label="Filter by area">
          <button type="button" className={`web-chip ${category === '' ? 'is-on' : ''}`} onClick={() => setCategory('')}>
            All areas
          </button>
          {AREAS.map(c => (
            <button
              key={c}
              type="button"
              className={`web-chip ${category === c ? 'is-on' : ''}`}
              onClick={() => setCategory(c)}
            >
              {auditCategoryLabel(c)}
            </button>
          ))}
        </div>
        <label className="web-audit-search">
          <Search size={14} aria-hidden />
          <input
            type="search"
            value={qtext}
            onChange={e => setQtext(e.target.value)}
            placeholder="Search actor or change"
            aria-label="Search audit history"
          />
        </label>
      </div>

      {q.isLoading ? (
        <LoadingState label="Loading audit history…" />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={qtext.trim() ? 'No matching activity' : 'No activity recorded'}
          description={qtext.trim()
            ? 'Try another search or area filter.'
            : 'Changes to attendance, payroll, employees and settings will appear here.'}
        />
      ) : (
        <div className="web-audit-groups">
          {groups.map(([day, rows]) => (
            <section key={day} className="web-audit-group panel glass-card">
              <header className="web-audit-day">{day}</header>
              <div className="web-audit-table" role="table">
                <div className="web-audit-thead" role="row">
                  <span>Time</span>
                  <span>Change</span>
                  <span>Actor</span>
                  <span>Area</span>
                </div>
                {rows.map(e => {
                  const open = openId === e.id
                  const details = hasDetails(e)
                  return (
                    <div key={e.id} className={`web-audit-row${open ? ' is-open' : ''}`}>
                      <button
                        type="button"
                        className="web-audit-row__main"
                        onClick={() => details && setOpenId(open ? null : e.id)}
                        disabled={!details}
                        aria-expanded={details ? open : undefined}
                      >
                        <span className="web-audit-time">{formatWhen(e.created_at).split(',').slice(-1)[0].trim()}</span>
                        <span className="web-audit-sum">
                          <strong>{auditSummary(e)}</strong>
                          <em>{auditActionLabel(e.action)}</em>
                        </span>
                        <span className="web-audit-actor">{e.actor_label ?? 'System'}</span>
                        <span className="web-pill web-pill--muted">{auditCategoryLabel(e.category)}</span>
                        {details && <ChevronDown size={16} className="web-audit-chev" aria-hidden />}
                      </button>
                      {open && details && (
                        <div className="web-audit-detail">
                          {e.old_values && Object.keys(e.old_values).length > 0 && (
                            <pre><span>Before</span>{JSON.stringify(e.old_values, null, 2)}</pre>
                          )}
                          {e.new_values && Object.keys(e.new_values).length > 0 && (
                            <pre><span>After</span>{JSON.stringify(e.new_values, null, 2)}</pre>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
          {typeof q.data?.total === 'number' && (
            <p className="web-audit-count">{entries.length} shown{q.data.total > entries.length ? ` of ${q.data.total}` : ''}</p>
          )}
        </div>
      )}
    </PageStack>
  )
}
