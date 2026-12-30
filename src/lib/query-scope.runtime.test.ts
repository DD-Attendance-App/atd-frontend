import { describe, expect, it } from 'vitest'
import { salaryListScopeMatches, scopeQueryStatus } from './query-scope'

describe('query scope', () => {
  it('treats mismatched salary months as out of scope', () => {
    expect(salaryListScopeMatches({ month: 11, year: 2026 }, 12, 2026)).toBe(false)
    expect(salaryListScopeMatches({ month: 12, year: 2026 }, 12, 2026)).toBe(true)
  })

  it('marks scope loading while fetching without verified data', () => {
    const loading = scopeQueryStatus(
      { isLoading: false, isFetching: true, isSuccess: false, fetchStatus: 'fetching' },
      false,
      true,
    )
    expect(loading.scopeLoading).toBe(true)
    expect(loading.scopeReady).toBe(false)
  })

  it('allows same-scope refresh without clearing ready state', () => {
    const refreshing = scopeQueryStatus(
      { isLoading: false, isFetching: true, isSuccess: true, fetchStatus: 'fetching' },
      true,
      true,
    )
    expect(refreshing.scopeLoading).toBe(false)
    expect(refreshing.scopeRefreshing).toBe(true)
    expect(refreshing.scopeReady).toBe(true)
  })
})