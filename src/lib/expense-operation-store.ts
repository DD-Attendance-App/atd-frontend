export type StoredTripOperation = {
  fingerprint: string
  tripKey: string
  proofKey: string
  fundKey: string
  tripId?: string
  proof?: { url: string; name: string; storage_ref?: string } | null
  fundDone: boolean
  step: 'pending_trip' | 'pending_proof' | 'pending_fund' | 'completed' | 'failed'
  lastError?: string
}

export type StoredFundOperation = {
  fingerprint: string
  fundKey: string
  proofKey: string
}

const TRIP_PREFIX = 'attivro-expense-trip-op:'
const FUND_PREFIX = 'attivro-expense-fund-op:'

export function newOperationKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
    const n = Math.random() * 16 | 0
    const v = ch === 'x' ? n : (n & 0x3 | 0x8)
    return v.toString(16)
  })
}

function tripStoreKey(companyId: string | null | undefined) {
  return `${TRIP_PREFIX}${companyId || 'default'}`
}

function fundStoreKey(companyId: string | null | undefined, tripId: string) {
  return `${FUND_PREFIX}${companyId || 'default'}:${tripId}`
}

export function readTripOperation(companyId: string | null | undefined): StoredTripOperation | null {
  try {
    const raw = localStorage.getItem(tripStoreKey(companyId))
    return raw ? JSON.parse(raw) as StoredTripOperation : null
  } catch {
    return null
  }
}

export function writeTripOperation(companyId: string | null | undefined, value: StoredTripOperation | null) {
  try {
    if (!value) localStorage.removeItem(tripStoreKey(companyId))
    else localStorage.setItem(tripStoreKey(companyId), JSON.stringify(value))
  } catch {
    /* ignore quota / private mode */
  }
}

export function readFundOperation(companyId: string | null | undefined, tripId: string): StoredFundOperation | null {
  try {
    const raw = localStorage.getItem(fundStoreKey(companyId, tripId))
    return raw ? JSON.parse(raw) as StoredFundOperation : null
  } catch {
    return null
  }
}

export function writeFundOperation(
  companyId: string | null | undefined,
  tripId: string,
  value: StoredFundOperation | null,
) {
  try {
    if (!value) localStorage.removeItem(fundStoreKey(companyId, tripId))
    else localStorage.setItem(fundStoreKey(companyId, tripId), JSON.stringify(value))
  } catch {
    /* ignore quota / private mode */
  }
}

export function ensureFundOperation(
  companyId: string | null | undefined,
  tripId: string,
  fingerprint: string,
): StoredFundOperation {
  const existing = readFundOperation(companyId, tripId)
  if (existing && existing.fingerprint === fingerprint) return existing
  const next = { fingerprint, fundKey: newOperationKey(), proofKey: newOperationKey() }
  writeFundOperation(companyId, tripId, next)
  return next
}
