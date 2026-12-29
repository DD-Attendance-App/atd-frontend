import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { readStoredCompanyId } from '../../../lib/admin-company-preference'
import { Spinner } from '../../../components/ui'
import { M3Div, M3Muted } from '../../components/ui-helpers'

type Workspace = { id: string; name: string; role: string | null; status: string }

export function WorkspaceSelectMobileContent() {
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
    <div className="m3-page" data-testid="workspace-select-native" style={{ padding: 16 }}>
      <h1 className="m3-screen-h1">Choose workspace</h1>
      <M3Muted style={{ display: 'block', marginBottom: 16 }}>
        Your account has access to more than one company. Pick which one to open.
      </M3Muted>
      {isLoading && <p role="status">Loading workspaces...</p>}
      {error && <p role="alert">Could not load workspaces.</p>}
      {switchError && <p role="alert">{switchError}</p>}
      {switchingWorkspace && <p role="status">Switching workspace…</p>}
      <M3Div className="m3-surface-card" style={{ display: 'grid', gap: 8 }}>
        {workspaces.map(w => (
          <button
            key={w.id}
            type="button"
            className="m3-btn m3-btn--tonal"
            disabled={busy != null || switchingWorkspace}
            onClick={() => void choose(w.id)}
          >
            <span>{w.name}</span>
            {busy === w.id ? <Spinner size={14} /> : <span>{w.role ?? 'member'}</span>}
          </button>
        ))}
      </M3Div>
    </div>
  )
}
