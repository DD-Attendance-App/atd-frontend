import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { advanceCreateFingerprint, readAdvanceOperation, writeAdvanceOperation } from './advance-operation'

const apiGet = vi.fn()
const apiPost = vi.fn()

vi.mock('./api', async () => {
  const { ApiError } = await import('./api-error')
  return {
    ApiError,
    isBrowserNetworkFailure: () => false,
    apiGet: (...args: unknown[]) => apiGet(...args),
    apiPost: (...args: unknown[]) => apiPost(...args),
  }
})

const company = 'co-1'
const employee = 'emp-1'
const token = 'token'

describe('advance workflow recovery', () => {
  beforeEach(() => {
    localStorage.clear()
    apiGet.mockReset()
    apiPost.mockReset()
    vi.resetModules()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('keeps pending operation keys in localStorage across simulated restarts', () => {
    const fingerprint = advanceCreateFingerprint({
      employee_id: employee,
      amount: 500,
      date: '2026-12-30',
      description: null,
      deduct_month: 12,
      deduct_year: 2026,
    })
    writeAdvanceOperation(company, employee, {
      fingerprint,
      operationKey: '11111111-1111-4111-8111-111111111111',
      employeeId: employee,
      step: 'pending',
    })
    expect(readAdvanceOperation(company, employee)?.operationKey).toBe('11111111-1111-4111-8111-111111111111')
    expect(localStorage.getItem(`attivro-advance-op:${company}:${employee}`)).toContain('11111111')
  })

  it('reconciles from server lookup after client state was cleared', async () => {
    const fingerprint = advanceCreateFingerprint({
      employee_id: employee,
      amount: 500,
      date: '2026-12-30',
      description: null,
      deduct_month: 12,
      deduct_year: 2026,
    })
    apiGet.mockImplementation(async (path: string) => {
      if (String(path).includes('fingerprint=')) {
        return {
          operations: [{
            workflow: 'advance_create',
            operation_key: '11111111-1111-4111-8111-111111111111',
            request_fingerprint: fingerprint,
            status: 'completed',
            advance_id: 'adv-1',
            result: { advance: { id: 'adv-1', amount: 500, date: '2026-12-30' } },
          }],
        }
      }
      return { operations: [] }
    })

    const { reconcileAdvanceSubmission } = await import('./advance-workflow')
    const { operations } = await apiGet('fingerprint=fixture')
    const result = await reconcileAdvanceSubmission({
      employee_id: employee,
      amount: 500,
      date: '2026-12-30',
      description: null,
      deduct_month: 12,
      deduct_year: 2026,
      adminToken: token,
      companyId: company,
    }, operations[0])
    expect(result.alreadyRecorded).toBe(true)
    expect(result.advance.id).toBe('adv-1')
    expect(apiPost).not.toHaveBeenCalled()
  })

  it('uses a new operation key for each explicit separate advance', async () => {
    const base = {
      employee_id: employee,
      amount: 500,
      date: '2026-12-30',
      description: null,
      deduct_month: 12,
      deduct_year: 2026,
    }
    apiGet.mockResolvedValue({ operations: [] })
    apiPost.mockImplementation(async (_p: string, body: { operation_key: string }) => {
      return { advance: { id: body.operation_key, amount: 500, date: '2026-12-30', operation_key: body.operation_key } }
    })

    const { reconcileAdvanceSubmission } = await import('./advance-workflow')
    const { startNewAdvanceOperation } = await import('./advance-workflow')
    startNewAdvanceOperation(company, employee)
    const first = await reconcileAdvanceSubmission({
      ...base,
      adminToken: token,
      companyId: company,
    })
    startNewAdvanceOperation(company, employee)
    const second = await reconcileAdvanceSubmission({
      ...base,
      adminToken: token,
      companyId: company,
    })
    expect(apiPost).toHaveBeenCalledTimes(2)
    const key1 = apiPost.mock.calls[0][1].operation_key
    const key2 = apiPost.mock.calls[1][1].operation_key
    expect(key1).not.toBe(key2)
    expect(first.advance.id).not.toBe(second.advance.id)
  })
  it('blocks implicit matching and retries a separate payment with its original key', async () => {
    const { reconcileAdvanceSubmission, startNewAdvanceOperation } = await import('./advance-workflow')
    const input = {
      employee_id: employee, amount: 500, date: '2026-12-30', description: null,
      deduct_month: 12, deduct_year: 2026, companyId: company, adminToken: token,
    }
    const previous = {
      workflow: 'advance_create', operation_key: 'previous', status: 'completed',
      request_fingerprint: advanceCreateFingerprint(input), result: { advance: { id: 'old' } },
    }
    apiGet.mockResolvedValue({ operations: [previous] })
    await expect(reconcileAdvanceSubmission(input)).rejects.toThrow(/Choose a previous payment/)
    expect(apiPost).not.toHaveBeenCalled()
    const separate = startNewAdvanceOperation(company, employee)
    apiPost.mockRejectedValueOnce(new Error('response lost')).mockResolvedValueOnce({ advance: { id: 'new' } })
    await expect(reconcileAdvanceSubmission(input)).rejects.toThrow(/response lost/)
    expect(readAdvanceOperation(company, employee)?.step).toBe('failed')
    await reconcileAdvanceSubmission(input)
    expect(apiPost.mock.calls.map(call => call[1].operation_key)).toEqual([separate.operationKey, separate.operationKey])
    expect(readAdvanceOperation(company, employee)).toBeNull()
  })
})
