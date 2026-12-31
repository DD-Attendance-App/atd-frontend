import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, Link, Outlet } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MobileChromeProvider, useMobileChrome, useMobileChromeState } from './MobileChromeContext'
import { MobileRouteErrorBoundary } from './MobileRouteErrorBoundary'
import { NativePageSwitch } from './NativePageSwitch'

vi.mock('./mobile-shell-ui', () => ({
  useMobileShellUi: () => true,
  getMobileShellUi: () => true,
  MOBILE_SHELL_MAX_WIDTH_PX: 767,
}))

function Shell({ nav }: { nav: { to: string; label: string }[] }) {
  const chrome = useMobileChromeState()
  return (
    <div>
      <header data-testid="chrome-title">{chrome.title ?? 'Platform'}</header>
      <MobileRouteErrorBoundary label="outlet"><Outlet /></MobileRouteErrorBoundary>
      <nav>{nav.map(item => <Link key={item.to} to={item.to}>{item.label}</Link>)}</nav>
    </div>
  )
}

function switchPage(title: string) {
  function Mobile() {
    useMobileChrome({ title })
    return <div data-testid="page">{title} body</div>
  }
  return function Switched() {
    return <NativePageSwitch mobile={Mobile} desktop={() => <div data-testid="desktop">desktop</div>} />
  }
}

const PLATFORM = [
  { to: '/platform', label: 'Overview', Page: switchPage('Platform overview') },
  { to: '/platform/companies', label: 'Companies', Page: switchPage('Companies') },
  { to: '/platform/users', label: 'Users', Page: switchPage('Users') },
  { to: '/platform/plans', label: 'Plans', Page: switchPage('Plans') },
  { to: '/platform/permissions', label: 'Permissions', Page: switchPage('Permissions') },
  { to: '/platform/audit', label: 'Audit', Page: switchPage('Platform audit') },
  { to: '/platform/settings', label: 'Settings', Page: switchPage('Platform settings') },
]

afterEach(() => vi.restoreAllMocks())

describe('Platform route chrome smoke', () => {
  it('opens platform routes without error boundary', async () => {
    render(
      <MemoryRouter initialEntries={['/platform']}>
        <MobileChromeProvider>
          <Routes>
            <Route element={<Shell nav={PLATFORM.map(p => ({ to: p.to, label: p.label }))} />}>
              {PLATFORM.map(p => (
                <Route key={p.to} path={p.to} element={<p.Page />} />
              ))}
            </Route>
          </Routes>
        </MobileChromeProvider>
      </MemoryRouter>,
    )
    for (const route of PLATFORM) {
      await act(async () => {
        screen.getByRole('link', { name: route.label }).click()
      })
      await waitFor(() => {
        expect(screen.getByTestId('page').textContent).toMatch(/body/)
      })
      expect(screen.queryByTestId('desktop')).toBeNull()
    }
  })
})