import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch, apiPost } from '../../lib/api'
import { SelfAttendanceActions } from './SelfAttendanceActions'

vi.mock('../../auth/AuthContext', () => ({ useAuth: () => ({
  empToken: 'fixture', employee: { id: 'employee', company_id: 'company', warehouse: { id: 'site' } },
}) }))
vi.mock('../../lib/api', () => ({ apiFetch: vi.fn(), apiGet: vi.fn(async () => ({ enabled: false })), apiPost: vi.fn() }))
const today = {
  policy: { self_attendance_enabled: true, self_attendance_require_approval: true, check_in_enabled: false },
  today: '2026-12-29', day_kind: { kind: 'working' }, punch: null, today_status: null, review_status: null,
}

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><SelfAttendanceActions compact /></QueryClientProvider>)
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(apiFetch).mockResolvedValue(today)
})

describe('Today card', () => {
  it.each([
    [{ day_kind: { kind: 'weekly_off' } }, /Weekly off/],
    [{ day_kind: { kind: 'holiday' } }, /Holiday/],
    [{ today_status: 'P' }, /Recorded: P/],
    [{ review_status: 'pending' }, /Pending administrator/],
    [{ protected: true }, /protected/],
    [{ policy: { ...today.policy, self_attendance_enabled: false } }, /disabled/],
  ] as const)('explains a blocked action', async (change, label) => {
    vi.mocked(apiFetch).mockResolvedValue({ ...today, ...change })
    open()
    await screen.findByText(label)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('submits a single request and waits for authoritative pending status', async () => {
    vi.mocked(apiPost).mockResolvedValue({ mode: 'request' })
    vi.mocked(apiFetch).mockResolvedValueOnce(today).mockResolvedValue({ ...today, review_status: 'pending' })
    open()
    const button = await screen.findByRole('button', { name: 'Mark attendance' })
    fireEvent.click(button)
    fireEvent.click(button)
    await screen.findByText(/Pending administrator/)
    expect(apiPost).toHaveBeenCalledTimes(1)
    expect(apiPost).toHaveBeenCalledWith('/api/employee/attendance/self-mark', { status: 'P', date: today.today }, 'fixture')
  })

  it('switches from check-in to check-out and closes the punch', async () => {
    const check = { ...today, policy: { ...today.policy, check_in_enabled: true } }
    const punch = { check_in_at: '2026-12-29T04:30:00Z' }
    vi.mocked(apiFetch).mockResolvedValueOnce(check)
      .mockResolvedValueOnce({ ...check, punch, today_status: 'P' })
      .mockResolvedValue({ ...check, today_status: 'P', punch: { ...punch, check_out_at: '2026-12-29T13:30:00Z' } })
    vi.mocked(apiPost).mockResolvedValue({ ok: true })
    open()
    fireEvent.click(await screen.findByText('Check in'))
    const exit = await screen.findByText('Check out')
    await waitFor(() => expect((exit as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(exit)
    await screen.findByText(/Out /)
    expect(apiPost).toHaveBeenCalledTimes(2)
    expect(screen.queryByText('Check out')).toBeNull()
  })

  it('does not claim a save on an unconfirmed response', async () => {
    vi.mocked(apiPost).mockResolvedValue({ ok: true })
    open()
    fireEvent.click(await screen.findByText('Mark attendance'))
    await screen.findByText(/Could not confirm/)
    expect(screen.queryByText(/Recorded/)).toBeNull()
  })
})
