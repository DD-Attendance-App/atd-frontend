/**
 * Settings IA + employee navigation regressions for Mobile V3 Round 2.
 */
import { render, screen, waitFor, act, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, Link, Outlet } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import {
  MobileChromeProvider,
  useMobileChrome,
  useMobileChromeState,
} from './MobileChromeContext'
import { NativePageSwitch } from './NativePageSwitch'
import { ADMIN_MORE_LINKS } from '../layouts/adminMobileNav'
import { SettingsHubMobileContent } from '../app/admin/SettingsHubMobileContent'
import { EmployeeSettingsMobileContent } from '../app/employee/EmployeeSettingsMobileContent'
import { MonthAttendanceCalendar } from '../components/MonthAttendanceCalendar'

vi.mock('./mobile-shell-ui', () => ({
  useMobileShellUi: () => true,
  getMobileShellUi: () => true,
  MOBILE_SHELL_MAX_WIDTH_PX: 767,
}))

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    employee: { name: 'Rai', emp_code: 'EMP008', warehouse_name: 'HQ' },
    logout: vi.fn(),
    admin: { display_name: 'Admin', email: 'a@x.com' },
  }),
}))

vi.mock('../../lib/platform', () => ({
  isNativeApp: () => true,
  nativePlatform: () => 'android' as const,
}))

function Shell() {
  const chrome = useMobileChromeState()
  return (
    <div>
      <header data-testid="chrome-title">{chrome.title ?? 'Home'}</header>
      <div data-testid="outlet">
        <Outlet />
      </div>
      <nav data-testid="nav">
        <Link to="/employee/settings">Employee Settings</Link>
        <Link to="/admin/settings">Admin Settings</Link>
        <Link to="/admin/settings/attendance">Go attendance</Link>
        <Link to="/admin/settings/leave-bonus">Go leave-bonus</Link>
        <Link to="/admin/settings/about">Go about</Link>
        <Link to="/admin/settings/notifications">Go notifications</Link>
      </nav>
    </div>
  )
}

function StubPage({ title }: { title: string }) {
  useMobileChrome({ title })
  return <div data-testid="page">{title}</div>
}

describe('Settings hubs IA', () => {
  it('admin More menu excludes Appearance and Help', () => {
    const labels = ADMIN_MORE_LINKS.map(l => l.label)
    expect(labels).toEqual(['Expenses', 'Requests', 'Reports', 'Organization', 'Settings'])
    expect(labels).not.toContain('Appearance')
    expect(labels).not.toContain('Help')
  })

  it('admin settings hub links attendance and leave-bonus separately, About & updates once, no Help', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/settings']}>
        <MobileChromeProvider>
          <Routes>
            <Route element={<Shell />}>
              <Route path="/admin/settings" element={<NativePageSwitch mobile={SettingsHubMobileContent} desktop={() => null} />} />
            </Route>
          </Routes>
        </MobileChromeProvider>
      </MemoryRouter>,
    )
    const outlet = await screen.findByTestId('outlet')
    await waitFor(() => expect(within(outlet).getByText('Attendance types')).toBeTruthy())
    expect(within(outlet).getByText('Leave bonus rules')).toBeTruthy()
    expect(within(outlet).getByText('About & updates')).toBeTruthy()
    expect(within(outlet).getByText('Notifications').closest('a')?.getAttribute('href')).toBe('/admin/settings/notifications')
    expect(within(outlet).queryByText('Help')).toBeNull()
    expect(within(outlet).queryByText('App updates')).toBeNull()
    expect(within(outlet).queryByText('About Attivro')).toBeNull()
    const leave = within(outlet).getByText('Leave bonus rules').closest('a')
    const types = within(outlet).getByText('Attendance types').closest('a')
    expect(leave?.getAttribute('href')).toBe('/admin/settings/leave-bonus')
    expect(types?.getAttribute('href')).toBe('/admin/settings/attendance')
    expect(leave?.getAttribute('href')).not.toBe(types?.getAttribute('href'))
  })

  it('employee settings exposes profile, appearance, about & updates, and sign out', async () => {
    render(
      <MemoryRouter initialEntries={['/employee/settings']}>
        <MobileChromeProvider>
          <Routes>
            <Route element={<Shell />}>
              <Route path="/employee/settings" element={<NativePageSwitch mobile={EmployeeSettingsMobileContent} desktop={() => null} />} />
            </Route>
          </Routes>
        </MobileChromeProvider>
      </MemoryRouter>,
    )
    const outlet = await screen.findByTestId('outlet')
    await waitFor(() => expect(within(outlet).getByText('My profile')).toBeTruthy())
    expect(within(outlet).getByText('Appearance')).toBeTruthy()
    expect(within(outlet).getByText('Notifications').closest('a')?.getAttribute('href')).toBe('/employee/settings/notifications')
    expect(within(outlet).getByText('About & updates')).toBeTruthy()
    expect(within(outlet).getByRole('button', { name: /sign out/i })).toBeTruthy()
    expect(within(outlet).queryByText('Help')).toBeNull()
    expect(within(outlet).getByText('About & updates').closest('a')?.getAttribute('href')).toBe('/employee/settings/about')
  })

  it('navigates distinct attendance vs leave-bonus destinations', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/settings']}>
        <MobileChromeProvider>
          <Routes>
            <Route element={<Shell />}>
              <Route path="/admin/settings" element={<StubPage title="Settings" />} />
              <Route path="/admin/settings/attendance" element={<StubPage title="Attendance types" />} />
              <Route path="/admin/settings/leave-bonus" element={<StubPage title="Leave bonus rules" />} />
              <Route path="/admin/settings/about" element={<StubPage title="About & updates" />} />
            </Route>
          </Routes>
        </MobileChromeProvider>
      </MemoryRouter>,
    )
    await act(async () => { screen.getByRole('link', { name: 'Go attendance' }).click() })
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe('Attendance types'))
    await act(async () => { screen.getByRole('link', { name: 'Go leave-bonus' }).click() })
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe('Leave bonus rules'))
    await act(async () => { screen.getByRole('link', { name: 'Go about' }).click() })
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe('About & updates'))
  })
})

describe('Dashboard monthly attendance rendering', () => {
  it('renders each day in its own cell (not one continuous run of numbers)', () => {
    const { container } = render(
      <MonthAttendanceCalendar month={12} year={2026} statusByDay={{}} todayISO="2026-12-19" compact />,
    )
    const days = container.querySelectorAll('.m3-mini-cal__day:not(.is-empty)')
    expect(days.length).toBe(31)
    expect([...days].map(d => d.textContent)).toEqual(
      Array.from({ length: 31 }, (_, i) => String(i + 1)),
    )
    expect(container.querySelector('.m3-mini-cal')).toBeTruthy()
    expect(container.querySelectorAll('.m3-mini-cal__dow')).toHaveLength(7)
  })
})
