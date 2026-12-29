import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Building2 } from 'lucide-react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { apiGet } from '../../lib/api'
import { Spinner } from '../../components/ui'
import { readStoredCompanyId } from '../../lib/admin-company-preference'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { WorkspaceSelectMobileContent } from '../../mobile/app/admin/WorkspaceSelectMobileContent'

type Workspace = { id: string; name: string; role: string | null; status: string }

export function WorkspaceSelectPage() {
  return <NativePageSwitch mobile={WorkspaceSelectMobileContent} desktop={WorkspaceSelectPageDesktop} />
}

function WorkspaceSelectPageDesktop() {
  const { admin, adminToken, switchCompany, switchingWorkspace } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState<string | null>(null)
  const [switchError, setSwitchError] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['workspaces', admin?.id, 'picker'],
    queryFn: () => apiGet<{ workspaces: Workspace[] }>('/api/admin/workspaces', adminToken!),
    enabled: !!adminToken && !!admin,
  })

  const workspaces = data?.workspaces ?? []
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'

  if (!admin) return <Navigate to="/" replace />

  const ids = admin.company_ids ?? []
  if (ids.length <= 1) return <Navigate to={from} replace />

  const stored = readStoredCompanyId(admin.id, ids)
  if (stored && admin.company_id === stored) {
    return <Navigate to={from} replace />
  }

  async function choose(id: string) {
    setBusy(id)
    setSwitchError('')
    try {
      await switchCompany(id)
      navigate(from, { replace: true })
    } catch (error) {
      setSwitchError(error instanceof Error ? error.message : 'Workspace switch failed')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="onboard-overlay onboard-overlay--boot" data-testid="workspace-select">
      <div className="workspace-boot glass-card" style={{ maxWidth: 420, width: '100%' }}>
        <div className="workspace-boot__logo" aria-hidden>
          <Building2 size={22} />
        </div>
        <h1 className="workspace-boot__text">Choose workspace</h1>
        <p className="workspace-boot__sub">Your account has access to more than one company. Pick which one to open.</p>

        {isLoading && <Spinner size={20} />}
        {error && <p className="alert alert--danger">Could not load workspaces.</p>}
        {switchError && <p className="alert alert--danger">{switchError}</p>}
        {switchingWorkspace && <p role="status">Switching workspace…</p>}

        <ul className="workspace-picker-list" style={{ listStyle: 'none', padding: 0, margin: '16px 0 0', display: 'grid', gap: 8 }}>
          {workspaces.map(w => (
            <li key={w.id}>
              <button
                type="button"
                className="auth-btn auth-btn--secondary"
                style={{ width: '100%', justifyContent: 'space-between' }}
                disabled={busy != null || switchingWorkspace}
                onClick={() => void choose(w.id)}
              >
                <span>{w.name}</span>
                {busy === w.id ? <Spinner size={14} /> : <span style={{ opacity: 0.7, fontSize: 12 }}>{w.role ?? 'member'}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}