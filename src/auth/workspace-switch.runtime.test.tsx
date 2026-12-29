import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'
import { apiGet } from '../lib/api'

vi.mock('../lib/supabase', () => ({
  supabaseConfigured: true,
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { access_token: 'tok', user: { id: 'admin' } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => undefined,
    },
  },
  oauthRedirectUrl: () => 'http://localhost',
}))

vi.mock('../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api')
  return { ...actual, apiGet: vi.fn(), apiPost: vi.fn(), apiPatch: vi.fn() }
})

const companyA = {
  id: 'admin', role: 'admin', permissions: ['dashboard:view'], company_id: 'co-a',
  company_ids: ['co-a', 'co-b'], company_role: 'admin', company_name: 'Alpha',
}
const companyB = {
  ...companyA, company_id: 'co-b', company_role: 'manager', company_name: 'Beta',
  permissions: ['attendance:view'], role: 'manager',
}

function Probe() {
  const { admin, switchCompany, switchingWorkspace, loading } = useAuth()
  return (
    <div>
      <div data-testid="loading">{String(loading)}</div>
      <div data-testid="switching">{String(switchingWorkspace)}</div>
      <div data-testid="company">{admin?.company_id ?? ''}</div>
      <div data-testid="name">{admin?.company_name ?? ''}</div>
      <div data-testid="role">{admin?.company_role ?? ''}</div>
      <div data-testid="perms">{(admin?.permissions ?? []).join(',')}</div>
      <button type="button" onClick={() => void switchCompany('co-b').catch(() => undefined)}>Switch</button>
    </div>
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.mocked(apiGet).mockReset()
})

describe('workspace switching lifecycle', () => {
  it('refreshes company name, role and permissions together', async () => {
    vi.mocked(apiGet).mockImplementation(async (path: string) => {
      if (path !== '/api/auth/me') throw new Error(path)
      const company = localStorage.getItem('atd-active-company::admin')
      return { type: 'admin', user: company === 'co-b' ? companyB : companyA }
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><AuthProvider><Probe /></AuthProvider></QueryClientProvider>)
    await waitFor(() => expect(screen.getByTestId('company').textContent).toBe('co-a'))
    screen.getByRole('button', { name: 'Switch' }).click()
    await waitFor(() => expect(screen.getByTestId('company').textContent).toBe('co-b'))
    expect(screen.getByTestId('name').textContent).toBe('Beta')
    expect(screen.getByTestId('role').textContent).toBe('manager')
    expect(screen.getByTestId('perms').textContent).toBe('attendance:view')
  })

  it('restores the previous workspace when the switch request fails', async () => {
    let switched = false
    vi.mocked(apiGet).mockImplementation(async () => {
      const company = localStorage.getItem('atd-active-company::admin')
      if (company === 'co-b' && !switched) {
        switched = true
        throw new Error('switch failed')
      }
      return { type: 'admin', user: company === 'co-b' ? companyB : companyA }
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><AuthProvider><Probe /></AuthProvider></QueryClientProvider>)
    await waitFor(() => expect(screen.getByTestId('name').textContent).toBe('Alpha'))
    screen.getByRole('button', { name: 'Switch' }).click()
    await waitFor(() => expect(screen.getByTestId('switching').textContent).toBe('false'))
    expect(screen.getByTestId('company').textContent).toBe('co-a')
    expect(screen.getByTestId('name').textContent).toBe('Alpha')
    expect(screen.getByTestId('role').textContent).toBe('admin')
  })
})
