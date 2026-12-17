import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { WorkspacePreparing } from '../components/WorkspacePreparing'
import { useWarehouse } from '../lib/warehouse'

/** New accounts with no warehouse must finish onboarding first. */
export function OnboardingGate() {
  const { warehouses, loading } = useWarehouse()
  const location = useLocation()
  const onOnboarding = location.pathname.startsWith('/admin/onboarding')

  if (loading) {
    return <WorkspacePreparing />
  }

  if (warehouses.length === 0 && !onOnboarding) {
    return <Navigate to="/admin/onboarding" replace />
  }

  if (warehouses.length > 0 && onOnboarding) {
    return <Navigate to="/admin" replace />
  }

  return <Outlet />
}