import { ApiError, apiGet, apiPost } from './api'
import {
  advanceCreateFingerprint,
  clearAdvanceOperation,
  readAdvanceOperation,
  writeAdvanceOperation,
  type StoredAdvanceOperation,
} from './advance-operation'
import { newOperationKey } from './expense-operation-store'

export type RecoverableAdvanceOperation = {
  workflow: 'advance_create'
  operation_key: string
  request_fingerprint: string
  status: 'pending' | 'completed' | 'failed'
  advance_id?: string | null
  result?: { advance?: { id: string; amount: number; date: string; description?: string | null; deduct_month?: number; deduct_year?: number } } | null
  last_error?: string | null
  updated_at?: string
}

export type AdvanceFormInput = {
  employee_id: string
  amount: number
  date: string
  description: string | null
  deduct_month: number
  deduct_year: number
}

export type AdvanceWorkflowResult = {
  advance: { id: string; amount: number; date: string; description?: string | null }
  reconciled: boolean
  alreadyRecorded: boolean
}

export async function listRecoverableAdvanceOperations(adminToken: string, employeeId: string) {
  const qs = new URLSearchParams({ employee_id: employeeId })
  const res = await apiGet<{ operations: RecoverableAdvanceOperation[] }>(
    `/api/admin/advances/operations?${qs}`,
    adminToken,
  )
  if (!Array.isArray(res.operations)) throw new Error('Could not verify previous payments.')
  return res.operations
}

export async function lookupAdvanceOperations(
  adminToken: string,
  employeeId: string,
  fingerprint: string,
) {
  const qs = new URLSearchParams({ employee_id: employeeId, fingerprint })
  const res = await apiGet<{ operations: RecoverableAdvanceOperation[] }>(
    `/api/admin/advances/operations?${qs}`,
    adminToken,
  )
  if (!Array.isArray(res.operations)) throw new Error('Could not verify previous payments.')
  return res.operations
}

export function clientUpdateRequiredMessage(error: unknown) {
  if (!(error instanceof ApiError) || error.code !== 'CLIENT_UPDATE_REQUIRED') return null
  const android = error.update?.android_min_version_name
  if (android) {
    return `${error.message} (Android ${android} or newer required.)`
  }
  return error.message
}

export type AdvanceSubmission = AdvanceFormInput & {
  adminToken: string
  companyId?: string | null
}

export function startNewAdvanceOperation(companyId: string | null | undefined, employeeId: string) {
  const operation: StoredAdvanceOperation = {
    fingerprint: '',
    operationKey: newOperationKey(),
    employeeId,
    step: 'separate',
  }
  writeAdvanceOperation(companyId, employeeId, operation)
  return operation
}

export function recoveryDetails(operation: RecoverableAdvanceOperation): AdvanceFormInput {
  return JSON.parse(operation.request_fingerprint) as AdvanceFormInput
}

export async function reconcileAdvanceSubmission(
  input: AdvanceSubmission,
  selected?: RecoverableAdvanceOperation,
): Promise<AdvanceWorkflowResult> {
  const { companyId, employee_id: employeeId, adminToken } = input
  const fingerprint = advanceCreateFingerprint(input)
  const pending = readAdvanceOperation(companyId, employeeId)
  const separate = pending?.step === 'separate'
  if (pending && !separate && pending.fingerprint !== fingerprint && !selected) {
    throw new Error('Check the previous payment before changing its details, or choose New separate payment.')
  }
  if (selected && selected.request_fingerprint !== fingerprint) {
    throw new Error('The selected payment does not match these details.')
  }

  // A fingerprint finds candidates. Only an explicit selection or a previously
  // allocated operation key identifies the intended payment.
  const matches = await lookupAdvanceOperations(adminToken, employeeId, fingerprint)
  if (readAdvanceOperation(companyId, employeeId)?.operationKey !== pending?.operationKey) {
    throw new Error('The active payment changed. Check the pay sheet before saving.')
  }
  const key = selected?.operation_key ?? pending?.operationKey
  const match = matches.find(op => op.operation_key === key && op.request_fingerprint === fingerprint)
  if (selected && !match) {
    throw new Error('This payment is no longer available. Refresh the pay sheet.')
  }
  if (!key && matches.length) {
    throw new Error('Choose a previous payment to recover, or choose New separate payment.')
  }
  if (selected && pending && pending.operationKey !== key) {
    throw new Error('Resolve the current payment before recovering another submission.')
  }
  if (match?.status === 'completed') {
    const advance = match.result?.advance
    if (!advance?.id || match.advance_id !== advance.id) {
      throw new Error('Could not verify the recorded advance. Refresh the pay sheet.')
    }
    if (pending?.operationKey === key) clearAdvanceOperation(companyId, employeeId)
    return { advance, reconciled: true, alreadyRecorded: true }
  }

  const operationKey = key ?? newOperationKey()
  const operation: StoredAdvanceOperation = { fingerprint, operationKey, employeeId, step: 'pending' }
  writeAdvanceOperation(companyId, employeeId, operation)
  if (readAdvanceOperation(companyId, employeeId)?.operationKey !== operationKey) {
    throw new Error('Payment storage is unavailable. Enable local storage before saving an advance.')
  }
  try {
    const res = await apiPost<{ advance: AdvanceWorkflowResult['advance'] }>('/api/admin/advances', {
      employee_id: employeeId,
      amount: input.amount,
      date: input.date,
      description: input.description,
      deduct_month: input.deduct_month,
      deduct_year: input.deduct_year,
      operation_key: operationKey,
    }, adminToken)
    if (!res.advance?.id) throw new Error('Could not verify the saved advance.')
    if (readAdvanceOperation(companyId, employeeId)?.operationKey === operationKey) {
      clearAdvanceOperation(companyId, employeeId)
    }
    return { advance: res.advance, reconciled: Boolean(match || (pending && !separate)), alreadyRecorded: false }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Advance could not be saved'
    if (readAdvanceOperation(companyId, employeeId)?.operationKey === operationKey) {
      writeAdvanceOperation(companyId, employeeId, { ...operation, step: 'failed', lastError: message })
    }
    throw error
  }
}
