import { useAuth } from '../auth/AuthContext'
import { tenantQueryKey } from '../lib/tenant-query'

/** Stable company-scoped React Query key (P1-C14). */
export function useTenantQueryKey(...parts: unknown[]) {
  const { admin } = useAuth()
  return tenantQueryKey(admin?.company_id, ...parts)
}

export function useCompanyId() {
  const { admin } = useAuth()
  return admin?.company_id ?? null
}
