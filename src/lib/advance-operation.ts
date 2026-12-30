export type StoredAdvanceOperation = {
  fingerprint: string
  operationKey: string
  employeeId: string
  step: 'separate' | 'pending' | 'completed' | 'failed'
  lastError?: string
}

const PREFIX = 'attivro-advance-op:'

function storeKey(companyId: string | null | undefined, employeeId: string) {
  return `${PREFIX}${companyId || 'default'}:${employeeId}`
}

export function advanceCreateFingerprint(input: {
  employee_id: string
  amount: number
  date: string
  description: string | null
  deduct_month: number
  deduct_year: number
}) {
  return JSON.stringify({
    employee_id: input.employee_id,
    amount: input.amount,
    date: input.date,
    description: input.description ?? null,
    deduct_month: input.deduct_month,
    deduct_year: input.deduct_year,
  })
}

export function readAdvanceOperation(
  companyId: string | null | undefined,
  employeeId: string,
): StoredAdvanceOperation | null {
  try {
    const raw = localStorage.getItem(storeKey(companyId, employeeId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredAdvanceOperation
    if (parsed.employeeId !== employeeId || !parsed.operationKey) return null
    if (parsed.step === 'separate') return parsed
    const details = JSON.parse(parsed.fingerprint)
    if (details.employee_id !== employeeId || advanceCreateFingerprint(details) !== parsed.fingerprint) return null
    return parsed
  } catch {
    return null
  }
}

export function writeAdvanceOperation(
  companyId: string | null | undefined,
  employeeId: string,
  value: StoredAdvanceOperation | null,
) {
  try {
    const key = storeKey(companyId, employeeId)
    if (!value) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify({ ...value, employeeId }))
  } catch {
    /* quota / private mode */
  }
}

export function clearAdvanceOperation(companyId: string | null | undefined, employeeId: string) {
  writeAdvanceOperation(companyId, employeeId, null)
}
