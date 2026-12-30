import type { UseQueryResult } from '@tanstack/react-query'

export type ScopeQueryStatus = {
  /** Selected scope has no verified data yet (initial load or scope change). */
  scopeLoading: boolean
  /** Verified data visible while a same-scope refresh is in flight. */
  scopeRefreshing: boolean
  /** Cached data matches the current query key and last fetch succeeded. */
  scopeReady: boolean
}

export function scopeQueryStatus(
  query: Pick<UseQueryResult, 'isLoading' | 'isFetching' | 'isSuccess' | 'fetchStatus'>,
  scopeReady: boolean,
  enabled = true,
): ScopeQueryStatus {
  const scopeLoading = enabled && !scopeReady && (query.isLoading || query.isFetching)
  const scopeRefreshing = enabled && scopeReady && query.isFetching && !query.isLoading
  return { scopeLoading, scopeRefreshing, scopeReady: enabled && scopeReady && query.isSuccess }
}

export function salaryListScopeMatches(
  data: { month?: number; year?: number } | undefined,
  month: number,
  year: number,
) {
  return !!data && data.month === month && data.year === year
}