import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiGet, apiPost, apiUpload } from './api'
import { readTripOperation, writeTripOperation } from './expense-operation-store'
import { createOrResumeExpenseTrip, PartialTripError } from './expense-trip-workflow'

vi.mock('./api', () => ({
  apiPost: vi.fn(),
  apiUpload: vi.fn(),
  apiGet: vi.fn(),
}))

const form = {
  employee_id: 'emp',
  category: 'qc',
  title: 'Site visit',
  location: '',
  start_date: '2026-12-29',
  end_date: '',
  notes: '',
  fund_amount: '500',
  given_by: 'Admin',
  payment_method: 'upi' as const,
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  vi.mocked(apiPost).mockReset()
  vi.mocked(apiUpload).mockReset()
  vi.mocked(apiGet).mockReset()
})

describe('expense trip create and retry', () => {
  it('does not create a second trip after a failed proof upload', async () => {
    vi.mocked(apiPost).mockResolvedValueOnce({ trip: { id: 'trip-1' } })
    vi.mocked(apiUpload).mockRejectedValueOnce(new Error('upload interrupted'))
    await expect(createOrResumeExpenseTrip({
      form, fundProofFile: new File(['x'], 'proof.png'), adminToken: 't', companyId: 'co',
    })).rejects.toBeInstanceOf(PartialTripError)
    vi.mocked(apiUpload).mockResolvedValueOnce({ url: 'u', name: 'proof.png', storage_ref: 'ref' })
    vi.mocked(apiPost).mockResolvedValueOnce({ ok: true })
    const resumed = await createOrResumeExpenseTrip({
      form, fundProofFile: new File(['x'], 'proof.png'), adminToken: 't', companyId: 'co',
    })
    expect(resumed.trip.id).toBe('trip-1')
    expect(vi.mocked(apiPost).mock.calls.filter(call => call[0] === '/api/admin/expenses')).toHaveLength(1)
  })

  it('continues the same trip after a failed fund entry', async () => {
    vi.mocked(apiPost)
      .mockResolvedValueOnce({ trip: { id: 'trip-2' } })
      .mockRejectedValueOnce(new Error('fund failed'))
    await expect(createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })).rejects.toThrow(/incomplete/)
    vi.mocked(apiPost).mockResolvedValueOnce({ ok: true })
    const resumed = await createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })
    expect(resumed.trip.id).toBe('trip-2')
    expect(vi.mocked(apiPost).mock.calls.filter(call => call[0] === '/api/admin/expenses')).toHaveLength(1)
  })

  it('retries a lost trip creation response with the same operation identifier', async () => {
    vi.mocked(apiPost).mockRejectedValueOnce(new Error('network lost'))
    await expect(createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash', fund_amount: '' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })).rejects.toThrow(/network lost/)
    const stored = readTripOperation('co')
    expect(stored?.tripKey).toBeTruthy()
    vi.mocked(apiPost).mockResolvedValueOnce({ trip: { id: 'trip-lost' } })
    const resumed = await createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash', fund_amount: '' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })
    expect(resumed.trip.id).toBe('trip-lost')
    const createCalls = vi.mocked(apiPost).mock.calls.filter(call => call[0] === '/api/admin/expenses')
    expect(createCalls).toHaveLength(2)
    expect((createCalls[0][1] as { operation_key: string }).operation_key)
      .toBe((createCalls[1][1] as { operation_key: string }).operation_key)
  })

  it('retries a lost fund response with the same fund operation identifier', async () => {
    vi.mocked(apiPost)
      .mockResolvedValueOnce({ trip: { id: 'trip-fund' } })
      .mockRejectedValueOnce(new Error('fund response lost'))
    await expect(createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })).rejects.toThrow(/incomplete/)
    const stored = readTripOperation('co')
    vi.mocked(apiPost).mockResolvedValueOnce({ ok: true })
    await createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })
    const fundCalls = vi.mocked(apiPost).mock.calls.filter(call => String(call[0]).includes('/funds'))
    expect(fundCalls).toHaveLength(2)
    expect((fundCalls[0][1] as { operation_key: string }).operation_key).toBe(stored?.fundKey)
    expect((fundCalls[1][1] as { operation_key: string }).operation_key).toBe(stored?.fundKey)
  })

  it('retries a lost proof response with the same proof operation identifier', async () => {
    vi.mocked(apiPost).mockResolvedValueOnce({ trip: { id: 'trip-proof' } })
    vi.mocked(apiUpload).mockRejectedValueOnce(new Error('proof response lost'))
    await expect(createOrResumeExpenseTrip({
      form, fundProofFile: new File(['x'], 'proof.png'), adminToken: 't', companyId: 'co',
    })).rejects.toBeInstanceOf(PartialTripError)
    const stored = readTripOperation('co')
    vi.mocked(apiUpload).mockResolvedValueOnce({ url: 'u', name: 'proof.png', storage_ref: 'ref' })
    vi.mocked(apiPost).mockResolvedValueOnce({ ok: true })
    await createOrResumeExpenseTrip({
      form, fundProofFile: new File(['x'], 'proof.png'), adminToken: 't', companyId: 'co',
    })
    expect(vi.mocked(apiUpload).mock.calls[0][0]).toContain(`operation_key=${stored?.proofKey}`)
    expect(vi.mocked(apiUpload).mock.calls[1][0]).toContain(`operation_key=${stored?.proofKey}`)
  })

  it('keeps operation identity after an application restart', async () => {
    vi.mocked(apiPost).mockResolvedValueOnce({ trip: { id: 'trip-restart' } })
    vi.mocked(apiUpload).mockRejectedValueOnce(new Error('upload interrupted'))
    await expect(createOrResumeExpenseTrip({
      form, fundProofFile: new File(['x'], 'proof.png'), adminToken: 't', companyId: 'co',
    })).rejects.toBeInstanceOf(PartialTripError)
    const before = readTripOperation('co')
    sessionStorage.clear()
    const afterRestart = readTripOperation('co')
    expect(afterRestart?.tripKey).toBe(before?.tripKey)
    vi.mocked(apiUpload).mockResolvedValueOnce({ url: 'u', name: 'proof.png', storage_ref: 'ref' })
    vi.mocked(apiPost).mockResolvedValueOnce({ ok: true })
    const resumed = await createOrResumeExpenseTrip({
      form, fundProofFile: new File(['x'], 'proof.png'), adminToken: 't', companyId: 'co',
    })
    expect(resumed.trip.id).toBe('trip-restart')
    expect(vi.mocked(apiPost).mock.calls.filter(call => call[0] === '/api/admin/expenses')).toHaveLength(1)
  })

  it('recovers an incomplete trip after client state is cleared', async () => {
    writeTripOperation('co', null)
    vi.mocked(apiGet).mockResolvedValueOnce({
      operations: [{
        workflow: 'trip_create',
        operation_key: 'trip-key-1',
        status: 'completed',
        trip_id: 'trip-recovered',
        expects_fund: true,
        result: { trip: { id: 'trip-recovered' } },
      }],
    })
    vi.mocked(apiPost).mockResolvedValueOnce({ ok: true })
    const resumed = await createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash' },
      fundProofFile: null,
      adminToken: 't',
      companyId: 'co',
      resume: true,
    })
    expect(resumed.trip.id).toBe('trip-recovered')
    expect(vi.mocked(apiPost).mock.calls.filter(call => call[0] === '/api/admin/expenses')).toHaveLength(0)
    expect((vi.mocked(apiPost).mock.calls[0][1] as { parent_key: string }).parent_key).toBe('trip-key-1')
  })

  it('starts a new operation identifier for a second legitimate trip', async () => {
    vi.mocked(apiPost)
      .mockResolvedValueOnce({ trip: { id: 'trip-a' } })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ trip: { id: 'trip-b' } })
      .mockResolvedValueOnce({ ok: true })
    const first = await createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })
    const second = await createOrResumeExpenseTrip({
      form: { ...form, payment_method: 'cash' }, fundProofFile: null, adminToken: 't', companyId: 'co',
    })
    expect(first.trip.id).toBe('trip-a')
    expect(second.trip.id).toBe('trip-b')
    const createCalls = vi.mocked(apiPost).mock.calls.filter(call => call[0] === '/api/admin/expenses')
    expect((createCalls[0][1] as { operation_key: string }).operation_key)
      .not.toBe((createCalls[1][1] as { operation_key: string }).operation_key)
  })
})
