/**
 * Regression for React #185 (Maximum update depth) on native routes.
 *
 * Reproduces the production failure mode:
 * - MobileChromeProvider + layout consumer + page consumer
 * - Inline chrome config objects every render
 * - Unstable stickyFooter JSX every render (no useMemo)
 * - Dynamic subtitle strings
 *
 * The previous fix (stable setChrome only) still looped because stickyFooter
 * remained in effect dependencies. This test must fail under that design.
 */
import { render, screen, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Route, Routes, Link } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MobileChromeProvider,
  MobileChromeStickySlot,
  useMobileChrome,
  useMobileChromeState,
} from './MobileChromeContext'

function Shell({ children }: { children?: ReactNode }) {
  const chrome = useMobileChromeState()
  return (
    <div data-testid="shell">
      <header data-testid="title">{chrome.title ?? 'brand'}</header>
      <div data-testid="body">{children}</div>
      <MobileChromeStickySlot />
    </div>
  )
}

/** Mimics Attendance: new stickyFooter element identity every render. */
function UnstableFooterPage({ label }: { label: string }) {
  const [ticks, setTicks] = useState(0)
  // Intentionally NOT memoized — production pages often recreate JSX.
  useMobileChrome({
    title: label,
    subtitle: `ticks ${ticks}`,
    stickyFooter: (
      <button type="button" data-testid="sticky" onClick={() => setTicks(t => t + 1)}>
        Save {label} ({ticks})
      </button>
    ),
  })
  return <div data-testid="page">{label} content</div>
}

function HomePage() {
  return <div data-testid="page">Home content</div>
}

function AppRoutes() {
  return (
    <MobileChromeProvider>
      <Shell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/attendance" element={<UnstableFooterPage label="Attendance" />} />
          <Route path="/salary" element={<UnstableFooterPage label="Salary" />} />
          <Route path="/settings" element={<UnstableFooterPage label="Settings" />} />
          <Route path="/profile" element={<UnstableFooterPage label="Profile" />} />
        </Routes>
      </Shell>
      <nav>
        <Link to="/">Home</Link>
        <Link to="/attendance">Attendance</Link>
        <Link to="/salary">Salary</Link>
        <Link to="/settings">Settings</Link>
        <Link to="/profile">Profile</Link>
      </nav>
    </MobileChromeProvider>
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('MobileChrome sticky-footer loop regression (#185)', () => {
  it('settles with unstable stickyFooter JSX (no max update depth)', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let renders = 0
    function CountingPage() {
      renders += 1
      useMobileChrome({
        title: 'Attendance',
        subtitle: `n=${renders}`,
        stickyFooter: <button type="button" data-testid="sticky">Save</button>,
      })
      return <div data-testid="page">Attendance content</div>
    }

    render(
      <MemoryRouter>
        <MobileChromeProvider>
          <Shell>
            <CountingPage />
          </Shell>
        </MobileChromeProvider>
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('page').textContent).toContain('Attendance')
      expect(screen.getByTestId('title').textContent).toBe('Attendance')
      expect(screen.getByTestId('sticky')).toBeTruthy()
    })

    // Allow a couple of layout passes; must not explode.
    await act(async () => {
      await Promise.resolve()
    })

    expect(renders).toBeLessThan(25)

    const depth = errSpy.mock.calls.some(args => {
      const text = args.map(String).join(' ')
      return text.includes('Maximum update depth') || text.includes('Too many re-renders') || text.includes('#185')
    })
    expect(depth).toBe(false)
  })

  it('navigates Home → Attendance → Salary → Settings → Profile without blanking', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(screen.getByTestId('page').textContent).toContain('Home')

    await act(async () => {
      screen.getByRole('link', { name: 'Attendance' }).click()
    })
    await waitFor(() => {
      expect(screen.getByTestId('page').textContent).toContain('Attendance')
      expect(screen.getByTestId('title').textContent).toBe('Attendance')
      expect(screen.getByTestId('sticky').textContent).toContain('Attendance')
    })

    await act(async () => {
      screen.getByRole('link', { name: 'Salary' }).click()
    })
    await waitFor(() => expect(screen.getByTestId('page').textContent).toContain('Salary'))

    await act(async () => {
      screen.getByRole('link', { name: 'Settings' }).click()
    })
    await waitFor(() => expect(screen.getByTestId('page').textContent).toContain('Settings'))

    await act(async () => {
      screen.getByRole('link', { name: 'Profile' }).click()
    })
    await waitFor(() => expect(screen.getByTestId('page').textContent).toContain('Profile'))

    // Sticky still interactive after navigations
    await act(async () => {
      screen.getByTestId('sticky').click()
    })
    await waitFor(() => expect(screen.getByTestId('sticky').textContent).toMatch(/\(1\)/))

    const depth = errSpy.mock.calls.some(args => String(args[0] ?? '').includes('Maximum update depth'))
    expect(depth).toBe(false)
  })
})
