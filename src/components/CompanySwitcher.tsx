import { useQuery } from '@tanstack/react-query'
import { Building2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { apiGet } from '../lib/api'
import { androidUi, adminScope } from '../lib/android-ui'

type Workspace = { id: string; name: string; role: string | null; status: string }

type Props = {
  className?: string
  compact?: boolean
}

export function CompanySwitcher({ className, compact }: Props) {
  const { admin, adminToken, switchCompany, switchingWorkspace } = useAuth()
  const navigate = useNavigate()

  const { data } = useQuery({
    queryKey: androidUi() ? ['workspaces', adminScope(admin)] : ['workspaces', admin?.id],
    ...(androidUi() ? { staleTime: 60_000 } : {}),
    queryFn: () => apiGet<{ workspaces: Workspace[]; active_company_id: string | null }>(
      '/api/admin/workspaces',
      adminToken!,
    ),
    enabled: !!adminToken && !!admin && (admin.company_ids?.length ?? 0) > 1,
  })

  const workspaces = data?.workspaces ?? []
  if (!admin || workspaces.length <= 1) return null

  return (
    <div className={className}>
      <label className="sr-only" htmlFor="company-switcher">Company workspace</label>
      <div
        className={`company-switcher${compact ? ' company-switcher--compact' : ''}`}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
      >
        <Building2 size={compact ? 14 : 16} aria-hidden />
        <select
          id="company-switcher"
          value={admin.company_id ?? ''}
          disabled={switchingWorkspace}
          onChange={e => {
            const id = e.target.value
            if (id && id !== admin.company_id) void switchCompany(id)
          }}
        >
          {workspaces.map(w => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
        {!compact && (
          <button type="button" className="auth-gate__ghost-btn" onClick={() => navigate('/admin/workspaces')}>
            Manage
          </button>
        )}
      </div>
    </div>
  )
}
