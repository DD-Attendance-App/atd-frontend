import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { BootScreen } from './RequireAuth'
import { PlatformAccessPage } from '../pages/platform/PlatformAccessPage'

export function RequirePlatformAdmin() {
  const { loading, admin } = useAuth()
  if (loading) return <BootScreen />
  if (!admin) return <Navigate to="/" replace />
  if (!admin.is_super_admin) return <PlatformAccessPage />
  return <Outlet />
}