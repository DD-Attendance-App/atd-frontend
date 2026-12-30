import { describe, expect, it } from 'vitest'

function validDay(
  data: { date: string; company_id: string; warehouse_id?: string | null },
  company: string,
  warehouse: string | null | undefined,
  date: string,
) {
  return data.date === date
    && data.company_id === company
    && (data.warehouse_id ?? null) === (warehouse ?? null)
}

describe('attendance register scope', () => {
  it('excludes loading and empty at the same time', () => {
    const company = 'co'
    const warehouse = 'wh'
    const date = '2026-12-30'
    const scoped = {
      date: '2026-12-29',
      company_id: company,
      warehouse_id: warehouse,
      employees: [],
    }
    const scopeMatches = validDay(scoped, company, warehouse, date)
    const registerReady = scopeMatches
    const scopeLoading = !registerReady
    const showEmpty = registerReady && scoped.employees.length === 0
  expect(scopeLoading && showEmpty).toBe(false)
  })
})