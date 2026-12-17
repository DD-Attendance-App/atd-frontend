import { ArrowLeft, LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'

function initials(name?: string | null, email?: string | null) {
  const base = (name || email || 'A').trim()
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

export function AdminProfilePage() {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="My profile"
          actions={
            <Link to="/admin/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>

      <div className="panel glass-card profile-card">
        <div className="profile-card__avatar" aria-hidden>
          {initials(admin?.display_name, admin?.email)}
        </div>
        <div>
          <p className="profile-card__name">{admin?.display_name || 'Admin'}</p>
          <p className="text-muted">{admin?.email || '—'}</p>
          <p className="text-muted" style={{ fontSize: '0.8125rem' }}>
            Role: {admin?.company_role || admin?.role || 'admin'}
          </p>
        </div>
      </div>

      <div className="panel">
        <div className="panel__body">
          <p className="text-muted" style={{ marginBottom: 12 }}>
            Password and Google sign-in are managed through the same credentials you used to register.
          </p>
          <Link to="/auth/forgot-password" className="btn btn--secondary btn--sm">
            Reset password via email
          </Link>
        </div>
      </div>

      <button type="button" className="btn btn--danger" onClick={() => void onSignOut()}>
        <LogOut size={16} /> Sign out
      </button>
    </PageStack>
  )
}