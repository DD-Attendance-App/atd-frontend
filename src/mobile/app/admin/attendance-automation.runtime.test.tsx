import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch } from '../../../lib/api'
import { MobileChromeProvider, MobileChromeStickySlot } from '../../integration/MobileChromeContext'
import { AttendanceAutomationMobileContent } from './AttendanceAutomationMobileContent'

const admin = vi.hoisted(() => ({ id: 'admin', company_id: 'company', role: 'admin', permissions: ['settings:edit', 'attendance:edit'] }))
vi.mock('../../../auth/AuthContext', () => ({ useAuth: () => ({ admin, adminToken: 'test' }) }))
const workspace = vi.hoisted(() => ({ activeWarehouseId: 'site' }))
vi.mock('../../../lib/warehouse', () => ({ useWarehouse: () => workspace }))
vi.mock('../../../lib/api', async () => ({ ...await import('../../../lib/api-error'), apiFetch: vi.fn() }))
vi.mock('../../../lib/format', () => ({ todayISO: () => '2026-12-28' }))

const api = vi.mocked(apiFetch)
const republic = { id: 'republic', name: 'Republic Day', holiday_date: '2026-01-26', kind: 'national',
  warehouse_id: null, region_code: null, is_active: true }
const policy = {
  self_attendance_enabled: false, self_attendance_require_approval: true, check_in_enabled: false,
  auto_mark_weekly_offs: true, auto_mark_holidays: true, attendance_reminder_enabled: true,
}
const holiday = {
  id: 'existing', name: 'New year', holiday_date: '2027-01-01', kind: 'custom',
  warehouse_id: null, region_code: null, is_active: true,
}
let client: QueryClient
let current: typeof policy
let days: number[]
let holidays: typeof holiday[]
let writes: Array<{ method: string; body: Record<string, unknown> }>
let fail: 'none' | 'lost' | 'weekly' | 'duplicate' | 'auto' | 'offline'
let gate: Promise<void>
let offsGate: Promise<void>
let holidayGate: Promise<void>
let readError: ApiError | undefined
let legacy: boolean
let legacyPolicy: boolean
let offsError: ApiError | undefined

afterEach(() => {
  focusManager.setFocused(undefined)
  delete document.documentElement.dataset.native
  delete document.documentElement.dataset.nativeAndroid
})

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15_000 } } })
  current = { ...policy }
  days = [0]
  holidays = [holiday]
  writes = []
  fail = 'none'
  gate = Promise.resolve()
  offsGate = Promise.resolve()
  holidayGate = Promise.resolve()
  readError = undefined
  legacy = false
  legacyPolicy = false
  offsError = undefined
  admin.id = 'admin'
  admin.company_id = 'company'
  workspace.activeWarehouseId = 'site'
  document.documentElement.dataset.native = 'true'
  document.documentElement.dataset.nativeAndroid = 'true'
  api.mockReset().mockImplementation(async (path, opts) => {
    const url = new URL(path, 'https://fixture.invalid')
    const method = opts?.method ?? 'GET'
    if (method !== 'GET') {
      const body = JSON.parse(String(opts?.body))
      writes.push({ method, body })
      await gate
      if (fail === 'offline') throw new ApiError('Lost response', 0)
      if (url.pathname.endsWith('/policy')) {
        const { expected, ...next } = body
        current = { ...current, ...next }
        if (fail === 'lost') throw new ApiError('Lost response', 0)
      }
      if (url.pathname.endsWith('/weekly-offs')) {
        if (fail === 'weekly') throw new ApiError('Changed elsewhere', 409)
        days = body.weekdays
      }
      if (url.pathname.endsWith('/holidays')) {
        if (fail === 'duplicate') throw new ApiError('duplicate key value violates unique constraint "uq_company_holidays_scope"', 400)
        holidays.push({ ...holiday, ...body, id: 'new' })
      }
      if (url.pathname.endsWith('/holidays/existing')) {
        if (method === 'DELETE') holidays = holidays.filter(h => h.id !== holiday.id)
        else holidays = holidays.map(h => h.id === holiday.id ? { ...h, ...body } : h)
      }
      if (url.pathname.endsWith('/auto-mark')) return { result: { marked: 0, error: fail === 'auto' ? 'database error' : undefined } }
      if (url.pathname.endsWith('/reminders/run')) return { notifications: 2, missing_count: 1 }
      return { ok: true }
    }
    if (url.pathname.endsWith('/policy')) return { policy: current, ...(legacyPolicy ? {} : { supports_expected_policy: true }) }
    if (url.pathname.endsWith('/weekly-offs')) {
      await offsGate
      if (offsError) throw offsError
      return {
        ...(legacy ? {} : { supports_expected_weekdays: true }),
        weekly_offs: days.length ? days.map(weekday => ({ weekday, warehouse_id: null }))
          : [{ weekday: 0, warehouse_id: null, is_active: false }],
      }
    }
    if (url.pathname.endsWith('/holidays')) {
      const rows = holidays.filter(h => h.holiday_date.startsWith(url.searchParams.get('year')!) &&
        (!h.warehouse_id || h.warehouse_id === url.searchParams.get('warehouse_id')))
      await holidayGate
      if (readError) throw readError
      return { holidays: rows }
    }
    return { missing: [], from: '2026-12-22', to: '2026-12-28' }
  })
})

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement
const toggle = (name: string) => screen.getByRole('switch', { name })
const page = () => <QueryClientProvider client={client}><MobileChromeProvider>
    <AttendanceAutomationMobileContent /><MobileChromeStickySlot />
  </MobileChromeProvider></QueryClientProvider>
const reads = () => api.mock.calls.filter(([path]) => path.includes('/holidays?'))
async function open() {
  const view = render(page())
  await screen.findByRole('switch', { name: 'Self attendance' })
  return view
}

describe('Attendance automation', () => {
  it('locates the duplicate in its actual year, retains the draft and dismisses the error', async () => {
    await open()
    fail = 'duplicate'
    fireEvent.change(screen.getByLabelText('Holiday date'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('Holiday name'), { target: { value: 'Draft' } })
    fireEvent.click(button('Add holiday'))
    await screen.findByText(/New year/)
    expect((screen.getByLabelText('Holiday list year') as HTMLInputElement).value).toBe('2027')
    expect((screen.getByLabelText('Holiday name') as HTMLInputElement).value).toBe('Draft')
    fireEvent.click(button('Dismiss message'))
    expect(screen.queryByText(/A holiday already exists/)).toBeNull()
    expect(button('Edit').disabled).toBe(false)
  })

  it('preserves an explicitly empty weekly schedule after restart', async () => {
    const view = await open()
    fireEvent.click(button('Sun'))
    fireEvent.click(button('Save settings'))
    await screen.findByText('Settings saved')
    expect(writes[0].body).toMatchObject({ weekdays: [], expected_weekdays: [0] })
    view.unmount()
    client.clear()
    await open()
    expect(button('Sun').getAttribute('aria-pressed')).toBe('false')
  })

  it('keeps the existing calendar visible when the draft crosses New Year', async () => {
    holidays.push(republic)
    await open()
    await screen.findByText(/Republic Day/)
    fireEvent.change(screen.getByLabelText('Holiday date'), { target: { value: '2027-01-01' } })
    expect(screen.queryByText(/Republic Day/)).not.toBeNull()
    expect(api.mock.calls.filter(([path]) => path.includes('/holidays?'))).toHaveLength(1)
  })

  it('shows a loaded calendar while a slower weekly-off read is pending', async () => {
    holidays.push(republic)
    let release!: () => void
    offsGate = new Promise<void>(resolve => { release = resolve })
    try {
      await open()
      await screen.findByText(/Republic Day/)
      expect(button('Save settings').disabled).toBe(true)
    } finally {
      release()
    }
  })
  it('waits for the company and site and starts one scoped read on first entry', async () => {
    admin.company_id = ''
    workspace.activeWarehouseId = ''
    holidays.push(republic)
    const view = render(page())
    expect(api).not.toHaveBeenCalled()
    admin.company_id = 'company'
    view.rerender(page())
    expect(api).not.toHaveBeenCalled()
    workspace.activeWarehouseId = 'site'
    view.rerender(page())
    await screen.findByText(/Republic Day/)
    expect(reads()).toHaveLength(1)
    expect(reads()[0][0]).toContain('year=2026&warehouse_id=site')
    expect(reads()[0][1]).toMatchObject({ cache: 'no-store', headers: { 'X-Company-Id': 'company' } })
  })

  it('shows cached holidays on 20 revisits without duplicate reads', async () => {
    holidays.push(republic)
    const first = await open()
    await screen.findByText(/Republic Day/)
    first.unmount()
    for (let i = 0; i < 20; i++) {
      const view = render(page())
      expect(screen.queryByText(/Republic Day/)).not.toBeNull()
      view.unmount()
    }
    expect(reads()).toHaveLength(1)
    expect(api).toHaveBeenCalledTimes(4)
  })

  it('distinguishes a pending read, a failure and a verified empty calendar', async () => {
    let release!: () => void
    holidayGate = new Promise<void>(resolve => { release = resolve })
    readError = new ApiError('unavailable', 503)
    await open()
    expect(screen.getByText('Loading holidays...')).toBeTruthy()
    expect(screen.queryByText(/No holidays/)).toBeNull()
    release()
    await screen.findByText('Could not load holidays.')
    readError = undefined
    fireEvent.click(button('Retry loading holidays'))
    await screen.findByText(/No holidays/)
    expect(reads()).toHaveLength(2)
    expect(api).toHaveBeenCalledTimes(5)
  })

  it('keeps rows and unsaved changes on resume and during a failed refresh', async () => {
    holidays.push(republic)
    await open()
    await screen.findByText(/Republic Day/)
    fireEvent.click(toggle('Check-in / check-out'))
    fireEvent.click(button('Fri'))
    fireEvent.change(screen.getByLabelText('Holiday name'), { target: { value: 'Draft' } })
    let release!: () => void
    holidayGate = new Promise<void>(resolve => { release = resolve })
    readError = new ApiError('offline', 0)
    await client.invalidateQueries({ refetchType: 'none' })
    focusManager.setFocused(false)
    focusManager.setFocused(true)
    await screen.findByText('Refreshing holidays...')
    expect(screen.getByText(/Republic Day/)).toBeTruthy()
    release()
    await screen.findByText(/Showing last loaded holidays/)
    expect(screen.getByText(/Republic Day/)).toBeTruthy()
    expect(toggle('Check-in / check-out').getAttribute('aria-checked')).toBe('true')
    expect(button('Fri').getAttribute('aria-pressed')).toBe('true')
    expect((screen.getByLabelText('Holiday name') as HTMLInputElement).value).toBe('Draft')
    expect(writes).toHaveLength(0)
    expect(reads()).toHaveLength(2)
  })

  it('discards late responses after a year change and isolates the site, account and company', async () => {
    holidays.push(republic)
    let release!: () => void
    holidayGate = new Promise<void>(resolve => { release = resolve })
    const view = await open()
    holidayGate = Promise.resolve()
    fireEvent.click(button('Next holiday year'))
    await screen.findByText(/New year/)
    await act(async () => { release() })
    expect(screen.queryByText(/Republic Day/)).toBeNull()
    expect(reads()[0][1]?.signal?.aborted).toBe(true)
    fireEvent.click(button('Previous holiday year'))
    await screen.findByText(/Republic Day/)
    holidays = []
    workspace.activeWarehouseId = 'different'
    view.rerender(page())
    await screen.findByText(/No holidays/)
    expect(screen.queryByText(/Republic Day/)).toBeNull()
    workspace.activeWarehouseId = 'site'
    admin.id = 'other'
    view.rerender(page())
    await screen.findByText(/No holidays/)
    admin.company_id = 'other'
    view.rerender(page())
    await screen.findByText(/No holidays/)
    expect(reads()).toHaveLength(6)
    expect(reads().at(-1)?.[1]?.headers).toEqual({ 'X-Company-Id': 'other' })
  })

  it('confirms a cross-year add without a speculative GET or a second destination read', async () => {
    holidays.push(republic)
    await open()
    await screen.findByText(/Republic Day/)
    fireEvent.change(screen.getByLabelText('Holiday date'), { target: { value: '2027-01-02' } })
    fireEvent.change(screen.getByLabelText('Holiday name'), { target: { value: 'Second day' } })
    expect(reads()).toHaveLength(1)
    fireEvent.click(button('Add holiday'))
    fireEvent.click(button('Add holiday'))
    await screen.findByText('Holiday added')
    expect(screen.getByText(/Second day/)).toBeTruthy()
    expect(reads()).toHaveLength(2)
    expect(writes).toHaveLength(1)
    fireEvent.click(button('Previous holiday year'))
    expect(screen.getByText(/Republic Day/)).toBeTruthy()
  })

  it('blocks a legacy weekly write before sending either part of a combined save', async () => {
    legacy = true
    await open()
    await screen.findByText(/Saving weekly offs requires a server update/)
    fireEvent.click(toggle('Check-in / check-out'))
    fireEvent.click(button('Mon'))
    fireEvent.click(button('Save settings'))
    await screen.findByText(/Weekly offs require a server update/)
    expect(writes).toHaveLength(0)
    expect(button('Mon').getAttribute('aria-pressed')).toBe('true')
    expect(toggle('Check-in / check-out').getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByText('Settings saved')).toBeNull()
    expect(api).toHaveBeenCalledTimes(4)
    legacy = false
    await act(async () => { await client.invalidateQueries({ queryKey: ['tenant', 'company', 'weekly-offs'] }) })
    await waitFor(() => expect(screen.queryByText(/Saving weekly offs requires a server update/)).toBeNull())
    fireEvent.click(button('Save settings'))
    await screen.findByText('Settings saved')
    expect(writes.map(w => w.method)).toEqual(['PATCH', 'PUT'])
  })

  it('keeps the calendar available during a failed weekly read and retries only settings', async () => {
    holidays.push(republic)
    offsError = new ApiError('unavailable', 503)
    await open()
    await screen.findByText(/Republic Day/)
    await screen.findByText(/Could not refresh attendance settings/)
    fireEvent.click(toggle('Reminders'))
    expect(button('Save settings').disabled).toBe(true)
    offsError = undefined
    fireEvent.click(button('Reload attendance settings'))
    await waitFor(() => expect(button('Save settings').disabled).toBe(false))
    expect(toggle('Reminders').getAttribute('aria-checked')).toBe('false')
    expect(reads()).toHaveLength(1)
    expect(writes).toHaveLength(0)
  })

  it('moves a holiday across years with one verified read and removes it from the source cache', async () => {
    await open()
    fireEvent.click(button('Next holiday year'))
    await screen.findByText(/New year/)
    fireEvent.click(button('Edit'))
    fireEvent.change(screen.getByLabelText('Holiday date'), { target: { value: '2026-12-31' } })
    expect(screen.getByText(/2027-01-01/)).toBeTruthy()
    fireEvent.click(button('Save holiday'))
    await screen.findByText('Holiday updated')
    expect(screen.getByText(/2026-12-31/)).toBeTruthy()
    fireEvent.click(button('Next holiday year'))
    expect(screen.queryByText(/New year/)).toBeNull()
    expect(reads()).toHaveLength(3)
    expect(writes).toHaveLength(1)
  })

  it('keeps input and reports compatibility failures without treating an unchanged calendar as a save', async () => {
    await open()
    fireEvent.click(button('Mon'))
    api.mockImplementationOnce(async () => { throw new ApiError('Weekly offs could not be saved. Check calendar setup.', 503) })
    fireEvent.click(button('Save settings'))
    await screen.findByText(/Calendar setup is incomplete/)
    expect(button('Mon').getAttribute('aria-pressed')).toBe('true')
    expect(button('Save settings').disabled).toBe(false)
    expect(screen.queryByText('Settings saved')).toBeNull()
    fireEvent.click(toggle('Self attendance'))
    api.mockImplementationOnce(async () => { throw new ApiError('Unknown field expected', 400) })
    fireEvent.click(button('Save settings'))
    await screen.findByText(/supports this app version/)
    expect(toggle('Self attendance').getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByText('Settings saved')).toBeNull()
  })

  it('keeps changes local, submits only edits once and reloads saved values on restart', async () => {
    const view = await open()
    let release!: () => void
    gate = new Promise<void>(resolve => { release = resolve })
    fireEvent.click(toggle('Self attendance'))
    fireEvent.click(button('Mon'))
    fireEvent.click(button('Tue'))
    fireEvent.click(button('Tue'))
    expect(writes).toHaveLength(0)
    fireEvent.click(button('Save settings'))
    fireEvent.click(button('Save settings'))
    await waitFor(() => expect(writes).toHaveLength(1))
    expect(button('Save settings').disabled).toBe(true)
    release()
    await screen.findByText('Settings saved')
    expect(writes).toEqual([
      { method: 'PATCH', body: { self_attendance_enabled: true, expected: { self_attendance_enabled: false } } },
      { method: 'PUT', body: { warehouse_id: null, weekdays: [0, 1], expected_weekdays: [0] } },
    ])
    view.unmount()
    client.clear()
    await open()
    expect(toggle('Self attendance').getAttribute('aria-checked')).toBe('true')
    expect(button('Mon').getAttribute('aria-pressed')).toBe('true')
    expect(button('Save settings').disabled).toBe(true)
  })

  it('retains drafts while background reads refresh untouched fields and flags conflicts', async () => {
    await open()
    fireEvent.click(toggle('Check-in / check-out'))
    fireEvent.click(button('Mon'))
    current = { ...current, self_attendance_enabled: true }
    days = [2]
    await act(async () => { await client.invalidateQueries() })
    await waitFor(() => expect(toggle('Self attendance').getAttribute('aria-checked')).toBe('true'))
    expect(toggle('Check-in / check-out').getAttribute('aria-checked')).toBe('true')
    expect(button('Mon').getAttribute('aria-pressed')).toBe('true')
    expect(button('Save settings').disabled).toBe(true)
    expect(writes).toHaveLength(0)
  })

  it('reconciles a lost response without replay and keeps a failed weekly draft', async () => {
    await open()
    fail = 'lost'
    fireEvent.click(toggle('Require approval'))
    fireEvent.click(button('Save settings'))
    await screen.findByText('Settings saved')
    expect(writes).toHaveLength(1)
    fail = 'weekly'
    fireEvent.click(toggle('Reminders'))
    fireEvent.click(button('Fri'))
    fireEvent.click(button('Save settings'))
    await screen.findByText(/Policy saved/)
    expect(button('Fri').getAttribute('aria-pressed')).toBe('true')
    expect(writes).toHaveLength(3)
  })

  it('loads the selected year, blocks duplicates and edits and removes existing holidays', async () => {
    await open()
    fireEvent.change(screen.getByLabelText('Holiday date'), { target: { value: '2027-01-01' } })
    fireEvent.click(button('Next holiday year'))
    await screen.findByText(/New year/)
    fireEvent.change(screen.getByLabelText('Holiday name'), { target: { value: 'New year' } })
    expect(button('Add holiday').disabled).toBe(true)
    fireEvent.click(button('Edit'))
    fireEvent.change(screen.getByLabelText('Holiday name'), { target: { value: 'New Year Day' } })
    fireEvent.click(button('Save holiday'))
    await screen.findByText('Holiday updated')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    fireEvent.click(button('Remove'))
    await screen.findByText('Holiday removed')
    confirm.mockRestore()
    expect(writes.map(x => x.method)).toEqual(['PATCH', 'DELETE'])
  })

  it('allows adding a holiday again after the matching row is inactive', async () => {
    holidays = [{ ...holiday, holiday_date: '2026-12-28', is_active: false }]
    await open()
    await screen.findByText(/Inactive/)
    fireEvent.change(screen.getByLabelText('Holiday name'), { target: { value: 'Year end' } })
    await waitFor(() => expect(button('Add holiday').disabled).toBe(false))
    fireEvent.click(button('Add holiday'))
    await screen.findByText('Holiday added')
    expect(writes).toEqual([{ method: 'POST', body: expect.objectContaining({ holiday_date: '2026-12-28', name: 'Year end' }) }])
  })

  it('retains an unconfirmed draft after an unsuccessful save and keeps action buttons locked', async () => {
    await open()
    fail = 'offline'
    fireEvent.click(toggle('Automatic holidays'))
    fireEvent.click(toggle('Automatic weekly offs'))
    fireEvent.click(button('Save settings'))
    await screen.findByText(/Could not confirm your changes/)
    expect(button('Save settings').disabled).toBe(false)
    expect(button('Auto-mark today').disabled).toBe(true)
    expect(button('Run reminders').disabled).toBe(true)
    expect(writes).toHaveLength(1)
  })

  it('saves policy on a legacy server without sending the expected field', async () => {
    legacyPolicy = true
    await open()
    fireEvent.click(toggle('Self attendance'))
    fireEvent.click(button('Save settings'))
    await screen.findByText('Settings saved')
    expect(writes).toEqual([{ method: 'PATCH', body: { self_attendance_enabled: true } }])
  })

  it('shows a friendly duplicate error and rejects nested auto-mark failures', async () => {
    await open()
    fail = 'duplicate'
    fireEvent.change(screen.getByLabelText('Holiday name'), { target: { value: 'Test' } })
    await waitFor(() => expect(button('Add holiday').disabled).toBe(false))
    fireEvent.click(button('Add holiday'))
    await screen.findByText(/A holiday already exists/)
    expect((screen.getByLabelText('Holiday name') as HTMLInputElement).value).toBe('Test')
    expect(screen.queryByText(/uq_company_holidays_scope/)).toBeNull()
    fail = 'auto'
    fireEvent.click(button('Auto-mark today'))
    await screen.findByText(/Could not confirm auto-mark/)
    fireEvent.click(button('Run reminders'))
    await screen.findByText(/2 reminders/)
    expect(writes).toHaveLength(3)
  })
})
