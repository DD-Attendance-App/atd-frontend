import type { AdminUser, EmployeeUser } from '../auth/AuthContext'
import type { DownloadPortal } from './download-portal'
import { readDownloadPortal } from './download-portal'

/**
 * Where “Back” on /download should go when the visitor is already signed in.
 */
export function downloadAppBackHref(
  admin: AdminUser | null,
  employee: EmployeeUser | null,
  portalHint?: DownloadPortal | null,
): string {
  if (employee) return '/employee/settings/about'
  if (admin) {
    const portal = portalHint ?? readDownloadPortal()
    if (portal === 'platform' || (admin.is_super_admin && !admin.company_id)) {
      return '/platform/settings/about'
    }
    return '/admin/settings/about'
  }
  return '/'
}

export function downloadAppBackLabel(
  admin: AdminUser | null,
  employee: EmployeeUser | null,
  portalHint?: DownloadPortal | null,
): string {
  if (employee) return 'Back to settings'
  if (admin) {
    const portal = portalHint ?? readDownloadPortal()
    if (portal === 'platform' || (admin.is_super_admin && !admin.company_id)) return 'Back to platform settings'
    return 'Back to settings'
  }
  return 'Back to sign in'
}