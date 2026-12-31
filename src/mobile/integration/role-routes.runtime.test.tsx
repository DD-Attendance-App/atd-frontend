/**
 * Provider-tree route smoke: real MobileChrome + NativePageSwitch + layout shell,
 * with content components that publish chrome like production MobileContent.
 */
import { render, screen, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Route, Routes, Link, Outlet } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MobileChromeProvider,
  MobileChromeStickySlot,
  useMobileChrome,
  useMobileChromeState,
} from './MobileChromeContext'
import { MobileRouteErrorBoundary } from './MobileRouteErrorBoundary'
import { NativePageSwitch } from './NativePageSwitch'

vi.mock('./mobile-shell-ui', () => ({
  useMobileShellUi: () => true,
  getMobileShellUi: () => true,
  MOBILE_SHELL_MAX_WIDTH_PX: 767,
}))

function RoleShell({ nav }: { nav: { to: string; label: string }[] }) {
  const chrome = useMobileChromeState()
  return (
    <div>
      <header data-testid="chrome-title">{chrome.title ?? 'Home'}</header>
      <MobileRouteErrorBoundary label="outlet">
        <Outlet />
      </MobileRouteErrorBoundary>
      <MobileChromeStickySlot />
      <nav>
        {nav.map(item => (
          <Link key={item.to} to={item.to}>{item.label}</Link>
        ))}
      </nav>
    </div>
  )
}

function Page({ title, withFooter }: { title: string; withFooter?: boolean }) {
  useMobileChrome({
    title,
    subtitle: `${title} sub`,
    stickyFooter: withFooter ? <button type="button" data-testid="sticky">Act {title}</button> : undefined,
  })
  return <div data-testid="page">{title} body</div>
}

function DesktopStub() {
  return <div data-testid="desktop">desktop</div>
}

function switchPage(title: string, withFooter?: boolean) {
  function Mobile() {
    return <Page title={title} withFooter={withFooter} />
  }
  return function Switched() {
    return <NativePageSwitch mobile={Mobile} desktop={DesktopStub} />
  }
}

const ADMIN = [
  { to: '/admin', label: 'Dashboard', Page: () => <div data-testid="page">Dashboard body</div> },
  { to: '/admin/attendance', label: 'Attendance', Page: switchPage('Attendance', true) },
  { to: '/admin/salary', label: 'Salary', Page: switchPage('Salary') },
  { to: '/admin/employees', label: 'Employees', Page: switchPage('Employees') },
  { to: '/admin/reports', label: 'Reports', Page: switchPage('Reports') },
  { to: '/admin/expenses', label: 'Expenses', Page: switchPage('Expenses') },
  { to: '/admin/requests', label: 'Requests', Page: switchPage('Requests') },
  { to: '/admin/organization', label: 'Organization', Page: switchPage('Organization') },
  { to: '/admin/settings', label: 'Settings', Page: switchPage('Settings') },
  { to: '/admin/settings/profile', label: 'Profile', Page: switchPage('Profile') },
  { to: '/admin/settings/attendance', label: 'Attendance types', Page: switchPage('Attendance types') },
  { to: '/admin/settings/leave-bonus', label: 'Leave bonus rules', Page: switchPage('Leave bonus rules') },
  { to: '/admin/settings/about', label: 'About & updates', Page: switchPage('About & updates') },
]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Admin role route chrome smoke', () => {
  it('opens every primary admin route without error boundary or #185', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <MobileChromeProvider>
          <Routes>
            <Route element={<RoleShell nav={ADMIN.map(a => ({ to: a.to, label: a.label }))} />}>
              {ADMIN.map(a => (
                <Route key={a.to} path={a.to} element={<a.Page />} />
              ))}
            </Route>
          </Routes>
        </MobileChromeProvider>
      </MemoryRouter>,
    )

    for (const route of ADMIN) {
      await act(async () => {
        screen.getByRole('link', { name: route.label }).click()
      })
      await waitFor(() => {
        expect(screen.getByTestId('page').textContent).toContain(route.label === 'Dashboard' ? 'Dashboard' : route.label)
      })
      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.queryByTestId('desktop')).toBeNull()
    }

    const depth = errSpy.mock.calls.some(args => {
      const t = args.map(String).join(' ')
      return t.includes('Maximum update depth') || t.includes('#185')
    })
    expect(depth).toBe(false)
  })
})
