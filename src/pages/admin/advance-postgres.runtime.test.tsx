import { createRequire } from 'node:module'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MobileChromeProvider } from '../../mobile/integration/MobileChromeContext'
import { advanceCreateFingerprint, readAdvanceOperation } from '../../lib/advance-operation'
import { ApiError, apiGet, apiPost } from '../../lib/api'
import { SalaryDetailPage } from './SalaryDetailPage'

// The v26 runner owns the temporary cluster and supplies its private connection.
const connection = JSON.parse(process.env.ATTIVRO_V26_TEST ?? 'null')
let config: { company: string; employee: string }
let mobile = false
let loseResponse = false

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    admin: { id: 'admin', company_id: config.company, permissions: ['salary:edit'] },
    adminToken: 'fixture',
  }),
}))
vi.mock('../../mobile/integration/useNativeMobileV3', () => ({
  useNativeMobileV3: () => mobile,
  isNativeMobileV3: () => mobile,
}))
vi.mock('../../lib/api', async () => ({
  ...await vi.importActual<typeof import('../../lib/api')>('../../lib/api'),
  apiGet: vi.fn(), apiPost: vi.fn(),
}))

async function query(sql: string, values: unknown[]) {
  if (!/^v26_[0-9a-f]{20}$/.test(connection.database) || !/^audit_[0-9a-f]{12}$/.test(connection.user)
    || !Number.isInteger(connection.port) || connection.port === 5432 || connection.port < 1024) {
    throw new Error('The disposable v26 runner is required.')
  }
  const { Client } = createRequire(import.meta.url)('../../../../atd-backend/node_modules/pg')
  const { user, password, port, database } = connection
  const client = new Client({ user, password, port, database, host: '127.0.0.1', ssl: false })
  await client.connect()
  try {
    return (await client.query(sql, values)).rows
  } finally {
    await client.end()
  }
}

function payments(): Promise<Array<{ id: string; amount: number }>> {
  return query('SELECT * FROM advance_payments WHERE company_id=$1 AND employee_id=$2 AND deduct_month=4 AND deduct_year=2026 ORDER BY id',
    [config.company, config.employee])
}

async function submit(_path: string, body: unknown) {
  const input = body as Parameters<typeof advanceCreateFingerprint>[0] & { operation_key: string }
  const rows = await query('SELECT create_advance_payment_idempotent_v1($1,$2,$3,$4,$5,$6,$7,$8,$9) AS result', [
    config.company, input.operation_key, advanceCreateFingerprint(input), input.employee_id,
    input.amount, input.date, input.description, input.deduct_month, input.deduct_year,
  ])
  if (loseResponse) {
    loseResponse = false
    throw new ApiError('response lost', 0)
  }
  return rows[0].result
}

function restart() {
  localStorage.clear()
  sessionStorage.clear()
}

async function open() {
  const view = render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/admin/salary/' + config.employee + '?month=4&year=2026']}>
        <MobileChromeProvider>
          <Routes><Route path="/admin/salary/:empId" element={<SalaryDetailPage />} /></Routes>
        </MobileChromeProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const add = await screen.findByRole('button', { name: mobile ? /^(Add|Close)$/ : /^(Add advance|Close)$/ })
  if (!screen.queryByText('Save advance')) fireEvent.click(add)
  const save = await screen.findByRole('button', { name: 'Save advance' }) as HTMLButtonElement
  await waitFor(() => expect(save.disabled).toBe(false))
  const form = save.closest('form')!
  fireEvent.change(form.querySelector('input')!, { target: { value: '500' } })
  fireEvent.change(form.querySelector('input[type="date"]')!, { target: { value: '2026-04-12' } })
  return { view, save }
}

async function loseCommittedPayment(save: HTMLButtonElement) {
  loseResponse = true
  fireEvent.click(save)
  await screen.findByText('response lost')
  expect(readAdvanceOperation(config.company, config.employee)?.step).toBe('failed')
}

describe.runIf(Boolean(connection))('v26 pay sheets on disposable PostgreSQL', () => {
  beforeEach(() => {
    restart()
    loseResponse = false
    vi.mocked(apiPost).mockReset().mockImplementation(submit)
    vi.mocked(apiGet).mockImplementation(async (path: string) => {
      if (path.includes('/operations')) {
        const qs = new URLSearchParams(path.split('?')[1])
        const fingerprint = qs.get('fingerprint')
        const scope = [config.company, qs.get('employee_id')]
        const rows = fingerprint
          ? await query('SELECT lookup_payroll_advance_operations_v1($1,$2,$3) AS result', [...scope, fingerprint])
          : await query('SELECT list_recoverable_payroll_operations_v1($1,$2) AS result', scope)
        return { operations: rows[0].result }
      }
      return {
        salary: {
          employee: { id: config.employee, emp_code: 'E1', name: 'Fixture', monthly_salary: 26000 },
          month: 4, year: 2026, totalWorkingDays: 26, perDay: 1000, presentDays: 20, absentDays: 0,
          halfDays: 0, extraDays: 0, typeBreakdown: [], absentDeduction: 0, halfdayDeduction: 0,
          bonusTotal: 0, grossEarning: 20000, additionalWork: 0, advanceTotal: 0, otherDeductions: 0,
          payableAmount: 20000, paidAmount: 0, balanceAmount: 20000, isFinalized: false,
          savedAt: '2026-04-01T00:00:00.000Z', payrollPreviewFingerprint: 'fp-1',
        },
        advances: await payments(),
      }
    })
  })

  it.each(['web', 'Android'])('%s recovers one committed payment after storage loss and retries a separate payment', async platform => {
    mobile = platform === 'Android'
    config = mobile ? connection.android : connection.web
    const before = await payments()
    expect(before).toHaveLength(0)
    const first = await open()
    await loseCommittedPayment(first.save)
    first.view.unmount()
    restart()
    const second = await open()
    const recorded = await payments()
    expect(recorded).toHaveLength(before.length + 1)
    const original = recorded[0]
    fireEvent.click(second.save)
    await screen.findByText(/Choose a previous payment to recover, or choose New separate payment\./)
    expect(vi.mocked(apiPost)).toHaveBeenCalledTimes(1)
    const choices = screen.getAllByRole('button', { name: /Recover previous payment/ })
    expect(choices).toHaveLength(recorded.length)
    fireEvent.click(screen.getByRole('button', { name: new RegExp('Recover previous payment.*' + original.id.slice(-8)) }))
    await screen.findByText(/already recorded/)
    expect(await payments()).toEqual(recorded)
    console.log(platform, 'lost response and cleared storage: 1 intended, 1 recorded')
    second.view.unmount()
    restart()
    const third = await open()
    fireEvent.click(await screen.findByRole('button', { name: 'New separate payment' }))
    const separate = readAdvanceOperation(config.company, config.employee)!
    expect(separate.step).toBe('separate')
    await loseCommittedPayment(third.save)
    expect(readAdvanceOperation(config.company, config.employee)?.operationKey).toBe(separate.operationKey)
    fireEvent.click(third.save)
    await screen.findByText(/already recorded/)
    expect(vi.mocked(apiPost)).toHaveBeenCalledTimes(2)
    const both = await payments()
    expect(both).toHaveLength(2)
    expect(both[0].id).not.toEqual(both[1].id)
    expect(both[0].amount).toEqual(both[1].amount)
    expect(readAdvanceOperation(config.company, config.employee)).toBeNull()
    console.log(platform, 'separate payment and lost response: 2 intended, 2 recorded')
    third.view.unmount()
    restart()
    const fourth = await open()
    fireEvent.click(fourth.save)
    await screen.findByText(/Choose a previous payment to recover, or choose New separate payment\./)
    expect(screen.getAllByRole('button', { name: /Recover previous payment/ })).toHaveLength(2)
    const other = both.find(row => row.id !== original.id)!
    fireEvent.click(screen.getByRole('button', { name: new RegExp('Recover previous payment.*' + other.id.slice(-8)) }))
    await screen.findByText(/already recorded/)
    expect(await payments()).toEqual(both)
    expect(vi.mocked(apiPost)).toHaveBeenCalledTimes(2)
    fourth.view.unmount()
    const fifth = await open()
    fireEvent.click(await screen.findByRole('button', { name: 'New separate payment' }))
    await loseCommittedPayment(fifth.save)
    const pending = readAdvanceOperation(config.company, config.employee)!
    fifth.view.unmount()
    sessionStorage.clear()
    const remounted = await open()
    expect(readAdvanceOperation(config.company, config.employee)?.operationKey).toBe(pending.operationKey)
    fireEvent.click(remounted.save)
    await screen.findByText(/already recorded/)
    expect(await payments()).toHaveLength(3)
    expect(vi.mocked(apiPost)).toHaveBeenCalledTimes(3)
    console.log(platform, 'multiple matches require selection; remount retained the third payment key')
  }, 20000)
})
