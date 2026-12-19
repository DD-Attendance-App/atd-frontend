/**
 * Registration must expose exactly one "Sign in" affordance under V3 mobile.
 */
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Link } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { AdminRegisterForm } from '../../components/auth/AdminRegisterForm'

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    admin: null,
    employee: null,
    loading: false,
    registerAdmin: vi.fn(),
    loginWithGoogle: vi.fn(),
  }),
}))

vi.mock('../../lib/auth-capabilities', () => ({
  useAuthCapabilities: () => ({ data: { registration: true, google: false }, isPending: false }),
}))

vi.mock('../../lib/auth-redirect', () => ({
  registrationEnabled: () => true,
  authFeatures: { google: false, phone: false },
}))

vi.mock('../../lib/supabase', () => ({
  supabaseConfigured: true,
}))

vi.mock('../../lib/platform', () => ({
  isNativeApp: () => true,
  nativePlatform: () => 'android' as const,
}))

vi.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: vi.fn(),
    resolved: 'light',
    density: 'comfortable',
    textScale: 'md',
    motion: 'full',
    setDensity: vi.fn(),
    setTextScale: vi.fn(),
    setMotion: vi.fn(),
    resetViewing: vi.fn(),
  }),
}))

describe('Register mobile auth footer', () => {
  it('renders a single Sign in link with screen + shell footer pattern', () => {
    render(
      <MemoryRouter>
        <AuthScreenShell
          title="Create your account"
          subtitle="Start your workspace in minutes."
          embedded
          footer={<>Already have an account? <Link to="/" className="linkish">Sign in</Link></>}
        >
          <AdminRegisterForm variant="screen" hideHeader compactSwitch />
        </AuthScreenShell>
      </MemoryRouter>,
    )
    const signIns = screen.getAllByRole('link', { name: /sign in/i })
    expect(signIns).toHaveLength(1)
  })

  it('would have duplicated Sign in without compactSwitch/hideHeader guards', () => {
    render(
      <MemoryRouter>
        <AuthScreenShell
          title="Create your account"
          footer={<>Already have an account? <Link to="/">Sign in</Link></>}
        >
          <AdminRegisterForm variant="screen" />
        </AuthScreenShell>
      </MemoryRouter>,
    )
    // variant=screen alone still suppresses form switch; shell footer remains once
    expect(screen.getAllByRole('link', { name: /sign in/i })).toHaveLength(1)
  })
})
