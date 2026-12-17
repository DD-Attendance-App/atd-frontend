import { ArrowLeft, LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'

export function EmployeeProfilePage() {
  const { employee, logout } = useAuth()
  const navigate = useNavigate()

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  const initials = (employee?.name || 'E').split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase()

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="My profile"
          actions={
            <Link to="/employee/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>

      <div className="panel glass-card profile-card">
        <div className="profile-card__avatar" aria-hidden>{initials}</div>
        <div>
          <p className="profile-card__name">{employee?.name}</p>
          <p className="text-muted">{employee?.emp_code}</p>
          <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Employee</p>
        </div>
      </div>

      <button type="button" className="btn btn--danger" onClick={() => void onSignOut()}>
        <LogOut size={16} /> Sign out
      </button>
    </PageStack>
  )
}