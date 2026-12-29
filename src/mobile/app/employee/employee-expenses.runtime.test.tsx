import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiDelete, apiGet, apiPost } from '../../../lib/api'
import { MobileChromeProvider } from '../../integration/MobileChromeContext'
import { EmployeeExpensesMobileContent } from './EmployeeExpensesMobileContent'

vi.mock('../../../auth/AuthContext', () => ({
  useAuth: () => ({ empToken: 'fixture', employee: { id: 'employee', company_id: 'company' } }),
}))
vi.mock('../../../lib/api', () => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiDelete: vi.fn(),
  apiUpload: vi.fn(),
}))
vi.mock('../../../lib/android-ui', () => ({ androidUi: () => true }))

const trip = {
  id: 'trip-1', title: 'QC visit', category: 'qc', start_date: '2026-12-20', status: 'open',
  totals: { given: 500, spent: 120, balance: 380 },
}
const detail = {
  trip,
  funds: [{ id: 'f1', amount: 500, given_date: '2026-12-20', given_by: 'Admin', payment_method: 'upi', proof_url: 'https://example.test/proof' }],
  lines: [{ id: 'l1', amount: 120, spend_date: '2026-12-21', category: 'food', description: 'Lunch', proof_url: 'https://example.test/slip', proof_name: 'slip.jpg' }],
  totals: trip.totals,
}

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <MobileChromeProvider>
          <EmployeeExpensesMobileContent />
        </MobileChromeProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.mocked(apiGet).mockReset().mockImplementation(async (path: string) => {
    if (path === '/api/employee/expenses') return { trips: [trip] }
    if (path === '/api/employee/expenses/trip-1') return detail
    throw new Error(path)
  })
  vi.mocked(apiPost).mockReset().mockResolvedValue({ ok: true })
  vi.mocked(apiDelete).mockReset().mockResolvedValue({ ok: true })
})

describe('Employee Android expenses', () => {
  it('opens a trip, shows proofs, and saves a spend', async () => {
    open()
    fireEvent.click(await screen.findByRole('button', { name: /QC visit/ }))
    await screen.findByText('Lunch')
    expect(screen.getByText('View proof')).toBeTruthy()
    expect(screen.getByText(/Slip \/ screenshot/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '80' } })
    fireEvent.change(screen.getByLabelText('Details'), { target: { value: 'Auto fare' } })
    fireEvent.click(screen.getByRole('button', { name: /Save expense/ }))
    await waitFor(() => expect(apiPost).toHaveBeenCalled())
    expect(vi.mocked(apiPost).mock.calls[0][0]).toBe('/api/employee/expenses/trip-1/lines')
    expect(vi.mocked(apiPost).mock.calls[0][1]).toMatchObject({ amount: 80, description: 'Auto fare' })
  })
})
