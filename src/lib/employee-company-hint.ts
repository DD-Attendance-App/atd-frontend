import { EMP_COMPANY_HINT_KEY } from '../auth/AuthContext'

const QUERY_KEYS = ['company', 'company_id', 'c'] as const

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function readEmployeeCompanyHint(): string | null {
  try {
    const v = localStorage.getItem(EMP_COMPANY_HINT_KEY)?.trim()
    return v && UUID_RE.test(v) ? v : null
  } catch {
    return null
  }
}

/** Persist kiosk / branded login link company id (AUTH-01). */
export function persistEmployeeCompanyHint(params: URLSearchParams | Readonly<URLSearchParams>): string | null {
  for (const key of QUERY_KEYS) {
    const raw = params.get(key)?.trim()
    if (raw && UUID_RE.test(raw)) {
      try {
        localStorage.setItem(EMP_COMPANY_HINT_KEY, raw)
      } catch {
        /* ignore */
      }
      return raw
    }
  }
  return readEmployeeCompanyHint()
}

export function setEmployeeCompanyHint(companyId: string | null | undefined) {
  if (!companyId?.trim() || !UUID_RE.test(companyId)) return
  try {
    localStorage.setItem(EMP_COMPANY_HINT_KEY, companyId.trim())
  } catch {
    /* ignore */
  }
}