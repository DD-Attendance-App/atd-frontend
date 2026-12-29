import type { AdminUser } from '../auth/AuthContext'
import { tenantQueryKey } from './tenant-query'

export function androidUi() {
  return typeof document !== 'undefined' && document.documentElement.matches(
    'html[data-native="true"][data-native-android="true"]',
  )
}

export function adminScope(admin: AdminUser | null) {
  return JSON.stringify([admin?.id, admin?.company_id, admin?.role, admin?.company_role, admin?.permissions])
}

/** Keep the tenant and resource prefixes used by invalidation. */
export function adminQueryKey(admin: AdminUser | null, ...parts: unknown[]) {
  const key = tenantQueryKey(admin?.company_id, ...parts)
  return androidUi() ? [...key, adminScope(admin)] : key
}
