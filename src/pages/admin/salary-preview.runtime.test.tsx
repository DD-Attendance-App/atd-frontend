import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiGet } from '../../lib/api'
import { SalaryDetailPage } from './SalaryDetailPage'

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    admin: { id: 'admin', company_id: 'co', permissions: ['salary:edit'] },
    adminToken: 'tok',
  }),
}))
vi.mock('../../mobile/integration/useNativeMobileV3', () => ({
  useNativeMobileV3: () => false,
  isNativeMobileV3: () => false,
}))
vi.mock('../../lib/api', async () => {
  const actual = await vi.importActual<typeof import('../../lib/api')>('../../lib/api')
  return { ...actual, apiGet: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn(), apiDownload: vi.fn() }
})

const salary = {
  employee: { id: 'emp', emp_code: 'E1', name: 'Fixture', monthly_salary: 26000 },
  month: 4, year: 2026, totalWorkingDays: 26, perDay: 1000, presentDays: 20, absentDays: 0,
  halfDays: 0, extraDays: 0, typeBreakdown: [], absentDeduction: 0, halfdayDeduction: 0,
  bonusTotal: 0, grossEarning: 20000, additionalWork: 0, advanceTotal: 0, otherDeductions: 0,
  payableAmount: 20000, paidAmount: 0, balanceAmount: 20000, isFinalized: false,
  savedAt: '2026-04-01T00:00:00.000Z', payrollPreviewFingerprint: 'fp-1',
}

let previewGate: Promise<void>
let previewFail = false
let previewSalary = 30000

beforeEach(() => {
  previewGate = Promise.resolve()
  previewFail = false
  previewSalary = 30000
  vi.mocked(apiGet).mockReset().mockImplementation(async (path: string) => {
    if (path.includes('monthly_salary=')) {
      await previewGate
      if (previewFail) throw new Error('preview failed')
      return { salary: { ...salary, employee: { ...salary.employee, monthly_salary: previewSalary }, grossEarning: 24000, payrollPreviewFingerprint: 'fp-2' } }
    }
    return { salary, advances: [] }
  })
})

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/admin/salary/emp?month=4&year=2026']}>
        <Routes>
          <Route path="/admin/salary/:empId" element={<SalaryDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('salary preview display states', () => {
  it('shows a verified payable and allows copying it', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('₹20,000').length).toBeGreaterThan(0))
    expect((screen.getByRole('button', { name: 'Set full paid' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('does not display or copy an incomplete preview while it is pending', async () => {
    let release!: () => void
    previewGate = new Promise(resolve => { release = resolve })
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('26000')).toBeTruthy())
    fireEvent.change(screen.getByDisplayValue('26000'), { target: { value: '30000' } })
    await waitFor(() => expect(screen.getByText('Calculating payable…')).toBeTruthy())
    expect((screen.getByRole('button', { name: 'Set full paid' }) as HTMLButtonElement).disabled).toBe(true)
    release()
    await waitFor(() => expect(screen.getByText('₹24,000')).toBeTruthy())
  })

  it('uses a failed preview state instead of a zero payable', async () => {
    previewFail = true
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('26000')).toBeTruthy())
    fireEvent.change(screen.getByDisplayValue('26000'), { target: { value: '30000' } })
    await waitFor(() => expect(screen.getByText('Preview failed')).toBeTruthy())
    expect(screen.queryByText('₹0')).toBeNull()
    expect((screen.getByRole('button', { name: 'Set full paid' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('treats a mismatched preview salary as stale', async () => {
    previewSalary = 29000
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('26000')).toBeTruthy())
    fireEvent.change(screen.getByDisplayValue('26000'), { target: { value: '30000' } })
    await waitFor(() => expect(screen.getByText('Preview outdated')).toBeTruthy())
    expect((screen.getByRole('button', { name: 'Set full paid' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
