import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { readStoredCompanyId } from '../lib/admin-company-preference'

/** ORG-01: Require an explicit workspace when the admin belongs to multiple companies. */
export function CompanySelectionGate() {
  const { admin } = useAuth()
  const location = useLocation()
  const onPicker = location.pathname.startsWith('/admin/workspaces')

  if (!admin || admin.is_super_admin) return <Outlet />

  const ids = admin.company_ids ?? []
  if (ids.length <= 1) return <Outlet />

  const stored = readStoredCompanyId(admin.id, ids)

  if (!stored && !onPicker) {
    return <Navigate to="/admin/workspaces" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}