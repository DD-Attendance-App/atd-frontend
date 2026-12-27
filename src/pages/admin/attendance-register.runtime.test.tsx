import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch } from '../../lib/api'
import { MobileChromeProvider, MobileChromeStickySlot } from '../../mobile/integration/MobileChromeContext'
import { HolidayMarkPrompt } from '../../components/HolidayMarkPrompt'
import { AttendancePage } from './AttendancePage'

const context = vi.hoisted(() => ({ native: false, company: 'company', warehouse: 'site' }))
vi.mock('../../mobile/integration/useNativeMobileV3', () => ({ useNativeMobileV3: () => context.native }))
vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ admin: { id: 'admin', permissions: ['attendance:edit'], company_id: context.company }, adminToken: 'fixture' }),
}))
vi.mock('../../lib/warehouse', () => ({
  useWarehouse: () => ({ activeWarehouseId: context.warehouse, warehouseLabel: 'Fixture' }),
}))
vi.mock('../../lib/api', async () => ({ ...await import('../../lib/api-error'), apiFetch: vi.fn() }))
vi.mock('../../lib/format', async () => ({
  ...await vi.importActual<typeof import('../../lib/format')>('../../lib/format'), todayISO: () => '2026-04-12',
}))
vi.mock('../../data/india-holidays', () => ({ getHolidayForDate: () => ({ name: 'Fixture', kind: 'national' }) }))
vi.mock('../../hooks/useModalNativeBack', () => ({ useModalNativeBack: vi.fn() }))

const date = '2026-04-12'
function person(id: string, status: string | null, revision: string | null, locked = false) {
  return { id, emp_code: id + '-code', name: id, status, revision, warehouse_id: 'site', protected: locked }
}
type Change = { employee_id: string; op: 'set' | 'clear'; status?: string; expected: string | null }
let employees: ReturnType<typeof person>[]
let posts: { date: string; warehouse_id: string; changes: Change[] }[]
let client: QueryClient
let failRead: 'none' | 'error' | 'truncated' | 'missing'
let outcome: 'ok' | 'conflict' | 'lost' | 'offline' | 'partial' | 'holidayRace'
let gate: Promise<void>
const api = vi.mocked(apiFetch)

beforeEach(() => {
  localStorage.clear()
  Object.assign(context, { native: false, company: 'company', warehouse: 'site' })
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  employees = [person('First', 'P', 'v1'), person('Second', 'A', 'v2'), person('Third', null, null)]
  posts = []
  failRead = 'none'
  outcome = 'ok'
  gate = Promise.resolve()
  api.mockReset().mockImplementation(async (path, options) => {
    if (options?.method !== 'POST') {
      if (failRead === 'error') throw new Error('Read failed')
      const params = new URLSearchParams(path.split('?')[1])
      return {
        company_id: (options?.headers as Record<string, string>)['X-Company-Id'],
        warehouse_id: params.get('warehouse_id'), date: params.get('date'),
        complete: true, count: employees.length + (failRead === 'truncated' ? 1 : 0),
        employees: employees.map(e => ({
          ...e, warehouse_id: params.get('warehouse_id'), revision: failRead === 'missing' ? undefined : e.revision,
        })),
        settings: ['P', 'A', 'HD'].map(code => ({ code, label: code, is_active: true })),
      }
    }
    const body = JSON.parse(String(options.body))
    posts.push(body)
    await gate
    if (outcome === 'holidayRace') {
      employees[2] = person('Third', 'L', 'other', true)
      throw new ApiError('Leave was marked while the dialog was open.', 409)
    }
    if (outcome === 'conflict') {
      employees[0] = person('First', 'HD', 'other')
      throw new ApiError('Another edit changed this mark.', 409)
    }
    if (outcome === 'offline') throw new ApiError('Connection lost', 0)
    const changes: Change[] = outcome === 'partial' ? body.changes.slice(0, 1) : body.changes
    for (const change of changes) {
      const row = employees.find(e => e.id === change.employee_id)!
      row.status = change.status ?? null
      row.revision = row.status ? 'new-' + posts.length : null
    }
    if (outcome === 'lost') throw new ApiError('Connection lost', 0)
    return { date, saved: changes.length }
  })
})

function app(holiday = false) {
  return (
    <QueryClientProvider client={client}>
      <MobileChromeProvider>
        {holiday ? <HolidayMarkPrompt /> : <AttendancePage />}
        <MobileChromeStickySlot />
      </MobileChromeProvider>
    </QueryClientProvider>
  )
}
const rowButton = (name: string) => screen.getByRole('button', { name: new RegExp(name) }) as HTMLButtonElement
const save = () => screen.getByRole('button', { name: /Save changes|No changes|Saving/ }) as HTMLButtonElement
async function ready() {
  const result = render(app())
  await screen.findByText('First')
  return result
}

describe.each([false, true])('real register handlers, native = %s', native => {
  beforeEach(() => { context.native = native })

  it('submits only the edited employee once and prevents in-flight changes', async () => {
    let finish!: () => void
    gate = new Promise<void>(resolve => { finish = resolve })
    await ready()
    fireEvent.click(rowButton('First'))
    const button = save()
    fireEvent.click(button)
    fireEvent.click(button)
    expect(rowButton('Second').disabled).toBe(true)
    expect(posts).toEqual([{ date, warehouse_id: 'site', changes: [
      { employee_id: 'First', warehouse_id: 'site', status: 'A', op: 'set', expected: 'v1' },
    ] }])
    finish()
    await screen.findByText('Attendance saved')
    expect(save().disabled).toBe(true)
    expect(api.mock.calls.filter(([, o]) => o?.method === 'POST')[0][0]).toBe('/api/admin/attendance/bulk')
  })

  it('leaves untouched blanks alone, removes reverted drafts and skips a no-op', async () => {
    await ready()
    expect(save().disabled).toBe(true)
    for (const name of ['First', 'Third']) {
      for (let i = 0; i < 4; i++) fireEvent.click(rowButton(name))
      expect(save().disabled).toBe(true)
    }
    fireEvent.click(save())
    expect(posts).toEqual([])
  })

  it('sets a blank then explicitly clears it and reloads a blank', async () => {
    const view = await ready()
    fireEvent.click(rowButton('Third'))
    fireEvent.click(save())
    await screen.findByText('Attendance saved')
    expect(posts[0].changes[0]).toMatchObject({ expected: null, status: 'P' })
    for (let i = 0; i < 3; i++) fireEvent.click(rowButton('Third'))
    fireEvent.click(save())
    await screen.findByText('Attendance saved')
    expect(posts[1].changes).toEqual([{ op: 'clear', employee_id: 'Third', warehouse_id: 'site', expected: 'new-1' }])
    view.unmount()
    client.clear()
    await ready()
    expect(rowButton('Third').textContent).toMatch(/\u2014$/)
  })

  it('does not rebase a draft on a background refresh without deliberate review', async () => {
    await ready()
    fireEvent.click(rowButton('First'))
    employees[0] = person('First', 'HD', 'other')
    await act(async () => { await client.invalidateQueries() })
    await screen.findByText(/First-code: current HD, yours A/)
    expect(save().disabled).toBe(true)
    fireEvent.click(screen.getByText('Keep my edits for review'))
    expect(posts).toHaveLength(0)
    fireEvent.click(save())
    await screen.findByText('Attendance saved')
    expect(posts[0].changes[0]).toMatchObject({ expected: 'other', status: 'A' })
  })

  it('keeps the draft, shows latest data on 409 and never retries automatically', async () => {
    outcome = 'conflict'
    await ready()
    fireEvent.click(rowButton('First'))
    fireEvent.click(save())
    await screen.findByText(/First-code: current HD, yours A/)
    expect(screen.getByText(/Another edit/)).toBeTruthy()
    expect(posts).toHaveLength(1)
    fireEvent.click(screen.getByText('Use latest marks'))
    expect(rowButton('First').textContent).toContain('HD')
    expect(save().disabled).toBe(true)
  })
})

it.each(['error', 'truncated', 'missing'] as const)('does not interpret an %s read as blank attendance', async mode => {
  failRead = mode
  render(app())
  await screen.findByText(/Unable to verify/)
  expect(save().disabled).toBe(true)
  expect(screen.queryByText('First')).toBeNull()
  expect(posts).toHaveLength(0)
})

it('isolates unsent edits by date, warehouse and company', async () => {
  const view = await ready()
  fireEvent.click(rowButton('First'))
  const input = screen.getByLabelText('Attendance date')
  fireEvent.change(input, { target: { value: '2026-04-13' } })
  await screen.findByText('First')
  expect(save().disabled).toBe(true)
  fireEvent.change(input, { target: { value: date } })
  await waitFor(() => expect(save().disabled).toBe(false))
  for (const key of ['company', 'warehouse'] as const) {
    const previous = context[key]
    context[key] = 'other'
    view.rerender(app())
    await screen.findByText('First')
    expect(save().disabled).toBe(true)
    context[key] = previous
    view.rerender(app())
    await waitFor(() => expect(save().disabled).toBe(false))
  }
})

it.each(['offline', 'partial', 'lost'] as const)('reconciles a %s response without replay or false success', async mode => {
  outcome = mode
  await ready()
  fireEvent.click(screen.getByRole('button', { name: 'Present all' }))
  fireEvent.click(save())
  if (mode === 'lost') await screen.findByText(/Latest attendance matches/)
  else await screen.findByText(/Review changes before saving/)
  expect(screen.queryByText('Attendance saved')).toBeNull()
  expect(posts).toHaveLength(1)
  expect(posts[0].changes.map(c => c.employee_id)).toEqual(['Second', 'Third'])
})

it('retains the draft when both the acknowledgement and verification read fail', async () => {
  outcome = 'lost'
  await ready()
  fireEvent.click(rowButton('First'))
  failRead = 'error'
  fireEvent.click(save())
  await screen.findByText(/Save outcome unknown/)
  expect(save().disabled).toBe(true)
  failRead = 'none'
  fireEvent.click(screen.getByText('Reload'))
  await screen.findByText(/First-code: current A, yours A/)
  expect(posts).toHaveLength(1)
  fireEvent.click(screen.getByText('Use latest marks'))
  expect(save().disabled).toBe(true)
})

it('refreshes after a holiday race and never resubmits a newly approved leave', async () => {
  outcome = 'holidayRace'
  render(app(true))
  fireEvent.click(await screen.findByText('Yes, mark holiday'))
  await screen.findByText(/Leave was marked/)
  await waitFor(() => expect((screen.getByText('Yes, mark holiday') as HTMLButtonElement).disabled).toBe(true))
  expect(posts).toHaveLength(1)
  expect(posts[0].changes[0]).toMatchObject({ expected: null, status: 'HD' })
  expect(employees[2].status).toBe('L')
})

it('limits holiday marking to confirmed blanks and uses insert-only expectations', async () => {
  employees.push(person('Leave', 'L', 'v3', true), person('Approved', null, null, true))
  render(app(true))
  fireEvent.click(await screen.findByText('Yes, mark holiday'))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(posts[0].changes).toEqual([{ employee_id: 'Third', warehouse_id: 'site', expected: null, status: 'HD', op: 'set' }])
})
