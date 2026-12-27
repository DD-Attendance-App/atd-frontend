/**
 * P1-C14: Tenant-aware React Query keys and cache isolation.
 * Multi-company switching must never reuse prior tenant cache entries.
 */

export type TenantScope = {
  companyId: string | null | undefined
}

export function tenantQueryKey(companyId: string | null | undefined, ...parts: unknown[]) {
  return ['tenant', companyId ?? 'none', ...parts] as const
}

/** Employee portal cache — scoped by authenticated employee id (FE-01). */
export function employeeQueryKey(employeeId: string | null | undefined, ...parts: unknown[]) {
  return ['emp', employeeId ?? 'none', ...parts] as const
}

export function clearEmployeeQueries(qc: {
  removeQueries: (filters: { queryKey: readonly unknown[] }) => void
}) {
  qc.removeQueries({ queryKey: ['emp'] })
}

export function companyStorageKey(base: string, companyId: string | null | undefined) {
  return `${base}::${companyId ?? 'none'}`
}

/** Drop all cached queries for a previous company (call on tenant switch / logout). */
export function removeTenantQueries(
  qc: { removeQueries: (filters: { queryKey: readonly unknown[] }) => void },
  companyId: string | null | undefined,
) {
  qc.removeQueries({ queryKey: ['tenant', companyId ?? 'none'] })
}

export function clearAllTenantQueries(qc: {
  removeQueries: (filters: { queryKey: readonly unknown[] }) => void
}) {
  qc.removeQueries({ queryKey: ['tenant'] })
}
