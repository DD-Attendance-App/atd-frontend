import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getSession = vi.fn()
const bootstrapAdminSession = vi.fn()

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => getSession(...args),
      exchangeCodeForSession: vi.fn(),
    },
  },
}))

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ bootstrapAdminSession }),
}))

vi.mock('../../mobile/integration/useNativeMobileV3', () => ({
  isNativeMobileV3: () => true,
  useNativeMobileV3: () => true,
}))

vi.mock('../../mobile/integration/NativeAuthV3Shell', () => ({
  NativeAuthV3Shell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="auth-shell">{children}</div>
  ),
}))

vi.mock('../../lib/oauth-params', () => ({
  oauthParamsFromLocation: () => new URLSearchParams(),
}))

vi.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({ theme: 'light', setTheme: vi.fn() }),
}))

import { AuthCallbackPage } from './AuthCallbackPage'

beforeEach(() => {
  getSession.mockReset()
  bootstrapAdminSession.mockReset()
  getSession.mockResolvedValue({ data: { session: null }, error: null })
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('AuthCallback loading UI', () => {
  it('renders a single Signing you in boot without nested brand or WorkspacePreparing', async () => {
    render(
      <MemoryRouter>
        <AuthCallbackPage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-callback-loading')).toBeTruthy()
    })

    expect(screen.getAllByText(/Signing you in/i)).toHaveLength(1)
    expect(document.querySelectorAll('.m3-boot__logo')).toHaveLength(1)
    expect(document.querySelectorAll('.auth-screen__brand')).toHaveLength(0)
    expect(document.querySelectorAll('.workspace-boot')).toHaveLength(0)
    expect(document.querySelectorAll('.auth-callback-boot')).toHaveLength(1)
  })

  it('shows one error surface with retry when session resolution fails', async () => {
    getSession.mockRejectedValueOnce(new Error('exchange failed'))

    render(
      <MemoryRouter>
        <AuthCallbackPage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText(/Sign-in problem/i)).toBeTruthy()
    })
    expect(screen.getByText(/exchange failed/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()
    expect(document.querySelectorAll('.auth-callback-boot')).toHaveLength(0)
    expect(document.querySelectorAll('.auth-screen__logo')).toHaveLength(1)
  })
})
