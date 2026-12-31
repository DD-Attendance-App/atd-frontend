/**
 * Regression: useMobileChrome must not enter a Maximum update depth loop.
 * That failure blanked every non-dashboard native route on Android (af70151).
 */
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MobileChromeProvider, MobileChromeStickySlot, useMobileChrome, useMobileChromeState } from './MobileChromeContext'
import { MobileRouteErrorBoundary } from './MobileRouteErrorBoundary'
import { NativePageSwitch } from './NativePageSwitch'

vi.mock('./mobile-shell-ui', () => ({
  useMobileShellUi: () => true,
  getMobileShellUi: () => true,
  MOBILE_SHELL_MAX_WIDTH_PX: 767,
}))

function ChromeConsumer({ title }: { title: string }) {
  useMobileChrome({ title, subtitle: `${title} sub` })
  return <div data-testid="page">{title}</div>
}

function Shell() {
  const chrome = useMobileChromeState()
  return (
    <div>
      <header data-testid="chrome-title">{chrome.title ?? 'brand'}</header>
      <Routes>
        <Route path="/home" element={<div data-testid="page">Home</div>} />
        <Route path="/attendance" element={<ChromeConsumer title="Attendance" />} />
        <Route path="/salary" element={<ChromeConsumer title="Salary" />} />
        <Route
          path="/boom"
          element={(
            <MobileRouteErrorBoundary label="/boom">
              <Boom />
            </MobileRouteErrorBoundary>
          )}
        />
      </Routes>
      <MobileChromeStickySlot />
    </div>
  )
}

function Boom(): never {
  throw new Error('intentional route failure')
}

function MobileOnly() {
  return <div data-testid="mobile-switch">mobile</div>
}

function DesktopOnly() {
  return <div data-testid="desktop-switch">desktop</div>
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('MobileChromeContext runtime', () => {
  it('publishes chrome for secondary routes without max-update-depth', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <MemoryRouter initialEntries={['/attendance']}>
        <MobileChromeProvider>
          <Shell />
        </MobileChromeProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('page').textContent).toBe('Attendance')
      expect(screen.getByTestId('chrome-title').textContent).toBe('Attendance')
    })

    const depthErrors = errSpy.mock.calls.filter(args =>
      String(args[0] ?? '').includes('Maximum update depth')
      || String(args[0] ?? '').includes('Too many re-renders'),
    )
    expect(depthErrors).toHaveLength(0)
  })

  it('renders salary chrome route after attendance without blanking', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/attendance']}>
        <MobileChromeProvider>
          <Shell />
        </MobileChromeProvider>
      </MemoryRouter>,
    )
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe('Attendance'))
    unmount()

    render(
      <MemoryRouter initialEntries={['/salary']}>
        <MobileChromeProvider>
          <Shell />
        </MobileChromeProvider>
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByTestId('page').textContent).toBe('Salary')
      expect(screen.getByTestId('chrome-title').textContent).toBe('Salary')
    })
  })

  it('shows route error UI instead of a blank screen', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/boom']}>
        <MobileChromeProvider>
          <Shell />
        </MobileChromeProvider>
      </MemoryRouter>,
    )
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain('This screen failed to load')
    expect(alert.textContent).toContain('intentional route failure')
    errSpy.mockRestore()
  })
})

describe('NativePageSwitch', () => {
  it('renders the mobile branch when native V3 is active', () => {
    render(
      <MemoryRouter>
        <NativePageSwitch mobile={MobileOnly} desktop={DesktopOnly} />
      </MemoryRouter>,
    )
    expect(screen.getByTestId('mobile-switch')).toBeTruthy()
    expect(screen.queryByTestId('desktop-switch')).toBeNull()
  })
})
