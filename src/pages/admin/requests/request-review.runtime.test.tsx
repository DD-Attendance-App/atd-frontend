import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch, apiGet } from '../../../lib/api'
import { RequestsPage } from '../RequestsPage'
import { EmployeeRequestsPage } from '../../employee/RequestsPage'

const context = vi.hoisted(() => ({ native: false, reviewer: true, company: 'company' }))
vi.mock('../../../mobile/integration/useNativeMobileV3', () => ({ useNativeMobileV3: () => context.native }))
vi.mock('../../../auth/AuthContext', () => ({
  useAuth: () => ({
    admin: { id: 'admin', company_id: context.company, permissions: context.reviewer ? ['requests:review'] : [] },
    adminToken: 'fixture', empToken: 'employee-fixture',
  }),
}))
vi.mock('../../../lib/warehouse', () => ({
  useWarehouse: () => ({ activeWarehouseId: 'site', warehouseLabel: 'Test site' }),
}))
vi.mock('../../../lib/api', async () => ({ ...await import('../../../lib/api-error'), apiFetch: vi.fn(), apiGet: vi.fn(), apiPost: vi.fn() }))

const days = ['2024-02-28', '2024-02-29', '2024-03-01']
const expected = {
  id: 'request', employee_id: 'employee', warehouse_id: 'site', request_type: 'leave',
  date_from: days[0], date_to: days[2], requested_status: 'L', reason: 'Fixture', ot_hours: null,
  marks: { [days[0]]: { status: 'P', revision: 'original', ot_hours: 2 } },
}
const row = { ...expected, employees: { name: 'Fixture employee', emp_code: 'E1' }, status: 'pending' }
const receipt = {
  request_id: row.id, status: 'approved', applied: 3, reviewed_by: 'admin', reviewed_at: '2026-04-15T12:00:00Z',
}
const initial = { status: 'pending', expected, target: 'L', days: 3, outcome: null }
let client: QueryClient
let result: unknown
let latest: unknown
let gate: Promise<void>
let previews: number
let patches: { decision: string; expected: typeof expected }[]
let lists: number
let failRefresh: boolean
let listedEmployee: string
const api = vi.mocked(apiFetch)

beforeEach(() => {
  context.company = 'company'
  context.reviewer = true
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  for (const name of ['attendance-day', 'salary-list', 'salary', 'dashboard']) {
    for (const company of ['company', 'other']) client.setQueryData(['tenant', company, name], { draft: 'keep' })
  }
  lists = 0
  failRefresh = false
  listedEmployee = expected.employee_id
  patches = []
  previews = 0
  gate = Promise.resolve()
  result = { outcome: receipt }
  latest = initial
  api.mockReset().mockImplementation(async (path, options) => {
    if (options?.method === 'PATCH') {
      patches.push(JSON.parse(String(options.body)))
      await gate
      if (result instanceof Error) throw result
      return result
    }
    if (path.includes('/review?')) {
      previews++
      if (previews === 1) return structuredClone(initial)
      if (latest instanceof Error) throw latest
      return latest
    }
    lists++
    if (failRefresh && lists > 1) throw new ApiError('List failed', 0)
    return { requests: [{ ...row, employee_id: listedEmployee }] }
  })
})

function app() {
  return <QueryClientProvider client={client}><RequestsPage /></QueryClientProvider>
}
async function open(reject = false) {
  render(app())
  fireEvent.click(await screen.findByRole('button', { name: reject ? 'Reject' : 'Approve' }))
  return await screen.findByRole('button', { name: reject ? 'Confirm rejection' : 'Confirm approval' }) as HTMLButtonElement
}
async function checkRefresh() {
  await waitFor(() => expect(lists).toBeGreaterThan(1))
  for (const name of ['attendance-day', 'salary-list', 'salary', 'dashboard']) {
    expect(client.getQueryState(['tenant', 'company', name])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['tenant', 'other', name])?.isInvalidated).toBe(false)
    expect(client.getQueryData(['tenant', 'company', name])).toEqual({ draft: 'keep' })
  }
  expect(patches).toHaveLength(1)
}

describe.each([false, true])('real request screen, native = %s', native => {
  beforeEach(() => { context.native = native })

  it('shows the existing mark, pins the displayed version, and submits only once', async () => {
    let release!: () => void
    gate = new Promise<void>(resolve => { release = resolve })
    const button = await open()
    expect(screen.getByText(/2024-02-28 .* P .* 2 OT hours/)).toBeTruthy()
    expect(patches).toHaveLength(0)
    await act(async () => { await client.invalidateQueries({ queryKey: ['tenant', 'company', 'admin-requests'] }) })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(button.disabled).toBe(true)
    expect(patches).toEqual([{ decision: 'approved', expected }])
    const call = api.mock.calls.find(([, opts]) => opts?.method === 'PATCH')
    expect(call?.[0]).toBe('/api/admin/requests/request?warehouse_id=site')
    expect(call?.[1]?.headers).toEqual({ 'X-Company-Id': 'company' })
    release()
    await screen.findByText(/Approved for 3/)
    await checkRefresh()
  })

  it('confirms rejection only with a zero-day receipt', async () => {
    result = { outcome: { ...receipt, status: 'rejected', applied: 0 } }
    fireEvent.click(await open(true))
    await screen.findByText('Rejected.')
    expect(patches[0].decision).toBe('rejected')
    await checkRefresh()
  })

  it.each([2, 0])('does not announce approval for a receipt covering %s of three days', async applied => {
    result = { outcome: { ...receipt, applied } }
    fireEvent.click(await open())
    await screen.findByText(/Decision unconfirmed/)
    expect(screen.queryByText(/Approved for/)).toBeNull()
    await checkRefresh()
  })

  it('shows changed marks after a conflict and waits for another confirmation', async () => {
    result = new ApiError('Stale', 409)
    latest = { ...initial, expected: { ...expected, marks: { [days[0]]: { status: 'A', revision: 'other', ot_hours: null } } } }
    fireEvent.click(await open())
    await screen.findByText(/Review the refreshed details/)
    expect(screen.getByText(/2024-02-28 .* A$/)).toBeTruthy()
    await checkRefresh()
    fireEvent.click(screen.getByText('Cancel'))
    expect(patches).toHaveLength(1)
  })

  it('verifies committed attendance after a lost response without another write', async () => {
    result = new ApiError('offline', 0)
    latest = {
      ...initial, status: 'approved', outcome: receipt,
      expected: { ...expected, marks: Object.fromEntries(days.map((day, i) =>
        [day, { status: 'L', revision: 'new' + i, ot_hours: i === 0 ? 2 : null }])) },
    }
    fireEvent.click(await open())
    await screen.findByText(/Verified from the latest records/)
    expect(previews).toBe(2)
    await checkRefresh()
  })

  it('asks for a status check if the follow-up read fails', async () => {
    result = new ApiError('offline', 0)
    latest = new ApiError('offline', 0)
    fireEvent.click(await open())
    await screen.findByText(/Decision unconfirmed. Check the request status/)
    expect(screen.queryByText(/Approved for|rolled back/i)).toBeNull()
    await checkRefresh()
  })

  it('retains the status check prompt if the whole list refresh also fails', async () => {
    result = new ApiError('offline', 0)
    latest = new ApiError('offline', 0)
    failRefresh = true
    fireEvent.click(await open())
    await screen.findByText(/Could not refresh requests|List failed/)
    expect(screen.getByText(/Decision unconfirmed. Check the request status/)).toBeTruthy()
    expect(screen.queryByText(/Approved for/)).toBeNull()
    expect(patches).toHaveLength(1)
  })

  it('refreshes a stale employee card without offering a decision on another employee', async () => {
    listedEmployee = 'other-employee'
    render(app())
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }))
    await screen.findByText(/Request changed or already reviewed/)
    expect(screen.queryByText('Confirm approval')).toBeNull()
    expect(patches).toHaveLength(0)
    await waitFor(() => expect(lists).toBeGreaterThan(1))
  })

  it.each([false, true])('withholds incomplete approval badges on the employee list = %s', async employee => {
    const data = { requests: [
      { ...row, status: 'approved', attendance_verified: false },
      { ...row, id: 'old', status: 'approved' },
      { ...row, id: 'complete', status: 'approved', attendance_verified: true },
    ] }
    api.mockResolvedValue(data)
    vi.mocked(apiGet).mockResolvedValue(data)
    if (employee) render(<QueryClientProvider client={client}><EmployeeRequestsPage /></QueryClientProvider>)
    else render(app())
    const warnings = await screen.findAllByText('Attendance unverified')
    expect(warnings).toHaveLength(2)
    // Only one confirmed card. The admin filter also contains "approved".
    expect(screen.getAllByText('approved', { selector: 'span' })).toHaveLength(1)
    expect(patches).toHaveLength(0)
  })

  it('does not allow a viewer to start a review', async () => {
    context.reviewer = false
    render(app())
    await screen.findByText('Fixture employee')
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    expect(previews).toBe(0)
  })
})
