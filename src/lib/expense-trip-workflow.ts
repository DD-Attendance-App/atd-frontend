import { apiGet, apiPost, apiUpload } from './api'
import {
  newOperationKey,
  readTripOperation,
  writeTripOperation,
  type StoredTripOperation,
} from './expense-operation-store'

export type TripCreateForm = {
  employee_id: string
  category: string
  title: string
  location: string
  start_date: string
  end_date: string
  notes: string
  fund_amount: string
  given_by: string
  payment_method: 'cash' | 'upi' | 'online'
}

export type RecoverableExpenseOperation = {
  workflow: 'trip_create' | 'fund_entry' | 'proof_upload'
  operation_key: string
  parent_key?: string | null
  status: 'pending' | 'completed' | 'failed'
  trip_id?: string | null
  expects_fund?: boolean
  result?: { trip?: { id: string }; fund?: { id: string } } | null
}

export type TripWorkflowProgress = {
  step: StoredTripOperation['step']
  message: string
}

const STEP_MESSAGE: Record<StoredTripOperation['step'], string> = {
  pending_trip: 'Creating trip…',
  pending_proof: 'Uploading payment proof…',
  pending_fund: 'Recording cash given…',
  completed: 'Trip created',
  failed: 'Trip workflow failed',
}

function fingerprint(form: TripCreateForm) {
  return JSON.stringify({
    employee_id: form.employee_id,
    category: form.category,
    title: form.title.trim(),
    location: form.location || null,
    start_date: form.start_date,
    end_date: form.end_date || null,
    notes: form.notes || null,
    fund_amount: form.fund_amount,
    given_by: form.given_by,
    payment_method: form.payment_method,
  })
}

function report(onProgress: ((progress: TripWorkflowProgress) => void) | undefined, step: StoredTripOperation['step'], message?: string) {
  onProgress?.({ step, message: message ?? STEP_MESSAGE[step] })
}

export class PartialTripError extends Error {
  tripId: string
  constructor(tripId: string, message: string) {
    super(message)
    this.tripId = tripId
  }
}

export async function listRecoverableExpenseOperations(adminToken: string) {
  const res = await apiGet<{ operations: RecoverableExpenseOperation[] }>('/api/admin/expenses/operations', adminToken)
  return res.operations ?? []
}

export function resumeStoredTripFromOperations(
  companyId: string | null | undefined,
  operations: RecoverableExpenseOperation[],
  form: TripCreateForm,
) {
  const tripOp = operations.find(op => op.workflow === 'trip_create')
  if (!tripOp) return null
  const proofOp = operations.find(op => op.workflow === 'proof_upload' && op.parent_key === tripOp.operation_key)
  const fundOp = operations.find(op => op.workflow === 'fund_entry' && op.parent_key === tripOp.operation_key)
  const stored: StoredTripOperation = {
    fingerprint: fingerprint(form),
    tripKey: tripOp.operation_key,
    proofKey: proofOp?.operation_key ?? newOperationKey(),
    fundKey: fundOp?.operation_key ?? newOperationKey(),
    tripId: tripOp.trip_id ?? tripOp.result?.trip?.id,
    proof: proofOp?.status === 'completed' ? (proofOp.result as StoredTripOperation['proof']) ?? null : null,
    fundDone: fundOp?.status === 'completed',
    step: tripOp.status === 'completed' ? (fundOp?.status === 'completed' ? 'completed' : 'pending_fund') : 'pending_trip',
  }
  writeTripOperation(companyId, stored)
  return stored
}

export async function createOrResumeExpenseTrip(input: {
  form: TripCreateForm
  fundProofFile: File | null
  adminToken: string
  companyId?: string | null
  resume?: boolean
  onProgress?: (progress: TripWorkflowProgress) => void
}): Promise<{ trip: { id: string } }> {
  const { form, fundProofFile, adminToken, companyId, onProgress } = input
  const needsProof = form.payment_method === 'upi' || form.payment_method === 'online'
  const expectsFund = Boolean(form.fund_amount && Number(form.fund_amount) > 0)
  const key = fingerprint(form)
  let pending = readTripOperation(companyId)

  if (!pending && input.resume) {
    const operations = await listRecoverableExpenseOperations(adminToken)
    pending = resumeStoredTripFromOperations(companyId, operations, form)
  }

  if (pending && pending.fingerprint !== key && !input.resume) {
    throw new Error('An incomplete trip is already in progress. Resume that trip or finish it before starting a different one.')
  }

  if (!pending) {
    pending = {
      fingerprint: key,
      tripKey: newOperationKey(),
      proofKey: newOperationKey(),
      fundKey: newOperationKey(),
      proof: null,
      fundDone: false,
      step: 'pending_trip',
    }
    writeTripOperation(companyId, pending)
  }

  if (expectsFund && needsProof && !fundProofFile && !pending.proof) {
    throw new Error('UPI / Online given requires a payment screenshot')
  }

  if (!pending.tripId) {
    pending.step = 'pending_trip'
    writeTripOperation(companyId, pending)
    report(onProgress, 'pending_trip')
    const created = await apiPost<{ trip: { id: string } }>('/api/admin/expenses', {
      employee_id: form.employee_id,
      category: form.category,
      title: form.title.trim(),
      location: form.location || null,
      start_date: form.start_date,
      end_date: form.end_date || null,
      notes: form.notes || null,
      created_by_name: form.given_by,
      operation_key: pending.tripKey,
      expects_fund: expectsFund,
    }, adminToken)
    pending.tripId = created.trip.id
    writeTripOperation(companyId, pending)
  }

  const tripId = pending.tripId
  if (expectsFund && !pending.fundDone) {
    try {
      if (fundProofFile && !pending.proof) {
        pending.step = 'pending_proof'
        writeTripOperation(companyId, pending)
        report(onProgress, 'pending_proof')
        const fd = new FormData()
        fd.append('file', fundProofFile)
        pending.proof = await apiUpload(
          `/api/admin/expenses/${tripId}/proofs?kind=fund&operation_key=${pending.proofKey}&parent_key=${pending.tripKey}`,
          fd,
          adminToken,
        )
        writeTripOperation(companyId, pending)
      }
      pending.step = 'pending_fund'
      writeTripOperation(companyId, pending)
      report(onProgress, 'pending_fund')
      await apiPost(`/api/admin/expenses/${tripId}/funds`, {
        amount: Number(form.fund_amount),
        given_by: form.given_by.trim() || 'Admin',
        given_date: form.start_date,
        payment_method: form.payment_method,
        proof_url: pending.proof?.storage_ref ?? pending.proof?.url ?? null,
        proof_name: pending.proof?.name ?? null,
        operation_key: pending.fundKey,
        parent_key: pending.tripKey,
      }, adminToken)
      pending.fundDone = true
      pending.step = 'completed'
      writeTripOperation(companyId, pending)
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Fund entry failed'
      pending.step = 'failed'
      pending.lastError = detail
      writeTripOperation(companyId, pending)
      report(onProgress, 'failed', `Trip was created, but the workflow is incomplete. ${detail} Retry continues this trip.`)
      throw new PartialTripError(
        tripId,
        `Trip was created, but the workflow is incomplete. ${detail} Retry continues this trip.`,
      )
    }
  }

  writeTripOperation(companyId, null)
  report(onProgress, 'completed')
  return { trip: { id: tripId } }
}
