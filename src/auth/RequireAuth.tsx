import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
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
  if (loading) return <WorkspacePreparing label="Signing you in…" />
  if (!employee) return <Navigate to="/" replace state={{ from: location }} />
  return <Outlet />
}

/** @deprecated Prefer WorkspacePreparing — kept for any remaining imports. */
export function BootScreen() {
  return <WorkspacePreparing label="Starting Attivro…" />
}
