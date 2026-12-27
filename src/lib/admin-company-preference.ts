const BASE = 'atd-active-company'

export function adminCompanyStorageKey(adminUserId: string) {
  return `${BASE}::${adminUserId}`
}

export function readStoredCompanyId(adminUserId: string | undefined, companyIds: string[]): string | null {
  if (!adminUserId || companyIds.length === 0) return null
  try {
    const stored = localStorage.getItem(adminCompanyStorageKey(adminUserId))?.trim()
    if (stored && companyIds.includes(stored)) return stored
  } catch {
    /* ignore */
  }
  if (companyIds.length === 1) return companyIds[0]
  return null
}

export function writeStoredCompanyId(adminUserId: string, companyId: string) {
  try {
    localStorage.setItem(adminCompanyStorageKey(adminUserId), companyId)
  } catch {
    /* ignore */
  }
}

export function clearStoredCompanyId(adminUserId: string) {
  try {
    localStorage.removeItem(adminCompanyStorageKey(adminUserId))
  } catch {
    /* ignore */
  }
}