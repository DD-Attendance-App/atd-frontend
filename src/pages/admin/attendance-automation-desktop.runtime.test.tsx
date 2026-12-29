import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from '../../lib/api'
import { AttendanceAutomationPage } from './settings/AttendanceAutomationPage'

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ admin: { id: 'admin', company_id: 'company', permissions: ['settings:edit', 'attendance:edit'] }, adminToken: 'test' }),
}))
vi.mock('../../lib/warehouse', () => ({ useWarehouse: () => ({ activeWarehouseId: 'site' }) }))
vi.mock('../../mobile/integration/useNativeMobileV3', () => ({
  useNativeMobileV3: () => false,
  isNativeMobileV3: () => false,
}))
vi.mock('../../lib/api', async () => ({ ...await import('../../lib/api-error'), apiFetch: vi.fn(), apiDownload: vi.fn() }))

const policy = {
  self_attendance_enabled: false, self_attendance_require_approval: true, check_in_enabled: false,
  auto_mark_weekly_offs: true, auto_mark_holidays: true, attendance_reminder_enabled: true,
  attendance_reminder_hour: 18, missing_lookback_days: 7, salary_working_days: 26, timezone: 'Asia/Kolkata',
}
let days = [0]
let writes: Array<{ method: string; body: Record<string, unknown> }>

beforeEach(() => {
  days = [0]
  writes = []
  vi.mocked(apiFetch).mockReset().mockImplementation(async (path, opts) => {
    const url = new URL(path, 'https://fixture.invalid')
    const method = opts?.method ?? 'GET'
    if (method !== 'GET') {
      const body = JSON.parse(String(opts?.body))
      writes.push({ method, body })
      if (url.pathname.endsWith('/weekly-offs')) days = body.weekdays
      if (url.pathname.endsWith('/policy')) return { ok: true }
      return { ok: true }
    }
    if (url.pathname.endsWith('/policy')) return { policy, supports_expected_policy: true }
    if (url.pathname.endsWith('/weekly-offs')) {
      return { supports_expected_weekdays: true, weekly_offs: days.map(weekday => ({ weekday, warehouse_id: null })) }
    }
    if (url.pathname.endsWith('/holidays')) return { holidays: [] }
    return { missing: [], from: '2026-12-22', to: '2026-12-28' }
  })
})

describe('desktop attendance automation', () => {
  it('toggles a weekly off and saves the expected previous schedule', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><AttendanceAutomationPage /></QueryClientProvider>)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sun' })).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Sat' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save weekly offs' }))
    await waitFor(() => expect(writes.some(write => write.body.weekdays)).toBe(true))
    expect(writes.find(write => Array.isArray(write.body.weekdays))?.body).toMatchObject({
      weekdays: [0, 6],
      expected_weekdays: [0],
    })
  })
})
