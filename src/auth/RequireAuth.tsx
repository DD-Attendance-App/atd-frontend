import { CalendarCheck } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { Spinner } from '../components/ui'
import { WorkspacePreparing } from '../components/WorkspacePreparing'

export function RequireAdmin() {
  const { loading, admin } = useAuth()
  const location = useLocation()
  if (loading) {
    return <WorkspacePreparing label="Signing you in…" />
  }
  if (!admin) return <Navigate to="/" replace state={{ from: location }} />
  return <Outlet />
}

export function RequireEmployee() {
  const { loading, employee } = useAuth()
  const location = useLocation()
  if (loading) return <BootScreen />
  if (!employee) return <Navigate to="/" replace state={{ from: location }} />
  return <Outlet />
}

export function BootScreen() {
  return (
    <div className="boot-screen">
      <div className="boot-screen__inner">
        <div className="boot-screen__logo" aria-hidden>
          <CalendarCheck size={22} />
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <Spinner size={16} />
          Starting Attivro…
        </div>
      </div>
    </div>
  )
}
