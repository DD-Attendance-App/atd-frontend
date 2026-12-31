import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AttendanceDraftProvider } from '../../hooks/useAttendanceRegister'
import { ApiError, apiFetch } from '../../lib/api'
import { MobileChromeProvider, MobileChromeStickySlot } from '../../mobile/integration/MobileChromeContext'
import { HolidayMarkPrompt } from '../../components/HolidayMarkPrompt'
import { AttendancePage } from './AttendancePage'

const context = vi.hoisted(() => ({ native: false, company: 'company', warehouse: 'site' }))
vi.mock('../../mobile/integration/useNativeMobileV3', () => ({ useNativeMobileV3: () => context.native }))
vi.mock('../../mobile/integration/mobile-shell-ui', () => ({
  MOBILE_SHELL_MAX_WIDTH_PX: 767,
  getMobileShellUi: () => context.native,
  useMobileShellUi: () => context.native,
}))
vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ admin: { id: 'admin', permissions: ['attendance:edit'], company_id: context.company }, adminToken: 'fixture' }),
}))
vi.mock('../../lib/warehouse', () => ({
  useWarehouse: () => ({ activeWarehouseId: context.warehouse, warehouseLabel: 'Fixture' }),
}))
vi.mock('../../lib/api', async () => {
  const { ApiError } = await import('../../lib/api-error')
  const apiFetch = vi.fn()
  return {
    ApiError,
    apiFetch,
    apiGet: (path: string, token?: string) => apiFetch(path, { method: 'GET', token }),
    apiPost: (path: string, body?: unknown, token?: string) =>
      apiFetch(path, { method: 'POST', body: JSON.stringify(body ?? {}), token }),
  }
})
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
    if (String(path).includes('day-kind')) {
      return { kind: 'holiday', holiday: { name: 'Fixture', kind: 'national' } }
    }
    if (options?.method !== 'POST') {
      if (failRead === 'error') throw new Error('Read failed')
      const params = new URLSearchParams(path.split('?')[1])
      return {
        company_id: (options?.headers as Record<string, string> | undefined)?.['X-Company-Id'],
        warehouse_id: params.get('warehouse_id'), date: params.get('date'),
        complete: true, count: employees.length + (failRead === 'truncated' ? 1 : 0),
        employees: employees.map(e => ({
          ...e, warehouse_id: params.get('warehouse_id'), revision: failRead === 'missing' ? undefined : e.revision,
          day_kind: 'weekly_off',
        })),
        settings: ['P', 'A', 'HD'].map(code => ({ code, label: code, is_active: true })),
      }
    }
    const body = JSON.parse(String(options.body ?? '{}'))
    posts.push(body)
    if (String(path).includes('auto-mark')) {
      await gate
      if (outcome === 'holidayRace') {
        employees[2] = person('Third', 'L', 'other', true)
        throw new ApiError('Leave was marked while the dialog was open.', 409)
      }
      for (const row of employees) {
        if (!row.protected && row.status === null) {
          row.status = body.force_status ?? 'HD'
          row.revision = 'new-' + posts.length
        }
      }
      return { ok: true, marked: employees.filter(e => e.status === (body.force_status ?? 'HD')).length }
    }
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
const rowButton = (name: string) => (
  context.native
    ? screen.getByRole('button', { name: `Cycle ${name}` })
    : screen.getByRole('button', { name: new RegExp(name) })
) as HTMLButtonElement
const save = () => screen.getByRole('button', { name: /Save changes|Save attendance|No changes|Saving/ }) as HTMLButtonElement
async function waitForFirstRow() {
  if (context.native) await screen.findByRole('button', { name: 'Cycle First' })
  else await screen.findByRole('button', { name: /First/ })
}
async function ready() {
  const result = render(app())
  await waitForFirstRow()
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
    expect(screen.getByText(/Weekly off/)).toBeTruthy()
    expect(rowButton('Third').textContent).not.toMatch(/\u2014$/)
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
  await waitForFirstRow()
  expect(save().disabled).toBe(true)
  fireEvent.change(input, { target: { value: date } })
  await waitFor(() => expect(save().disabled).toBe(false))
  for (const key of ['company', 'warehouse'] as const) {
    const previous = context[key]
    context[key] = 'other'
    view.rerender(app())
    await waitForFirstRow()
    expect(save().disabled).toBe(true)
    context[key] = previous
    view.rerender(app())
    await waitFor(() => expect(save().disabled).toBe(false))
  }
})

it.each(['offline', 'partial', 'lost'] as const)('reconciles a %s response without replay or false success', async mode => {
  context.native = false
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
  context.native = false
  outcome = 'holidayRace'
  render(app(true))
  fireEvent.click(await screen.findByRole('button', { name: /Yes, mark/ }))
  await screen.findByText(/Leave was marked/)
  expect(posts).toHaveLength(1)
  expect(posts[0]).toMatchObject({ force_status: 'HD' })
  expect(employees[2].status).toBe('L')
})

it('limits holiday marking to confirmed blanks and uses insert-only expectations', async () => {
  context.native = false
  employees.push(person('Leave', 'L', 'v3', true), person('Approved', null, null, true))
  render(app(true))
  fireEvent.click(await screen.findByRole('button', { name: /Yes, mark/ }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(posts[0]).toMatchObject({ force_status: 'HD', date })
})

describe('Android pilot register', () => {
  beforeEach(() => {
    context.native = true
    client.setDefaultOptions({ queries: { staleTime: 15_000, retry: false } })
    document.documentElement.dataset.native = 'true'
    document.documentElement.dataset.nativeAndroid = 'true'
  })

  afterEach(() => {
    delete document.documentElement.dataset.native
    delete document.documentElement.dataset.nativeAndroid
  })

  function pilot(open: boolean) {
    return (
      <QueryClientProvider client={client}>
        <MobileChromeProvider>
          <AttendanceDraftProvider>
            {open && <AttendancePage />}
          </AttendanceDraftProvider>
          <MobileChromeStickySlot />
        </MobileChromeProvider>
      </QueryClientProvider>
    )
  }

  it('restores the same scoped draft after navigation and locks a pending save', async () => {
    let finish!: () => void
    gate = new Promise(resolve => { finish = resolve })
    employees.push(person('Locked', 'P', 'v4', true))
    const view = render(pilot(true))
    fireEvent.click(await screen.findByRole('button', { name: 'A for First' }))
    expect(screen.getByText(/Weekly off/)).toBeTruthy()
    expect(screen.getByText('Pending').closest('span')?.textContent).toBe('0Pending')
    expect(screen.queryByRole('button', { name: 'A for Locked' })).toBeNull()
    view.rerender(pilot(false))
    view.rerender(pilot(true))
    expect(screen.getByRole('button', { name: 'A for First' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(save())
    view.rerender(pilot(false))
    view.rerender(pilot(true))
    expect(save().disabled).toBe(true)
    finish()
    await screen.findByText('Attendance saved')
    expect(posts).toHaveLength(1)
    expect(posts[0].changes).toEqual([{ employee_id: 'First', warehouse_id: 'site', expected: 'v1', op: 'set', status: 'A' }])
    expect(api.mock.calls.filter(([path]) => String(path).includes('/attendance/day?'))).toHaveLength(2)
  })

  it('isolates drafts by warehouse and leaves protected rows read-only', async () => {
    const view = render(pilot(true))
    fireEvent.click(await screen.findByRole('button', { name: 'A for First' }))
    context.warehouse = 'other'
    view.rerender(pilot(true))
    await screen.findByRole('button', { name: 'P for First' })
    expect(save().disabled).toBe(true)
    context.warehouse = 'site'
    view.rerender(pilot(true))
    await waitFor(() => expect(save().disabled).toBe(false))
  })
})
