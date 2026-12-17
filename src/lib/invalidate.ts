import type { QueryClient } from '@tanstack/react-query'

/** Invalidate one or more query key prefixes (partial match), including tenant-scoped keys. */
export function invalidateKeys(qc: QueryClient, keys: string[][]) {
  return Promise.all([
    ...keys.map(queryKey => qc.invalidateQueries({ queryKey })),
    // P1-C14: also invalidate company-prefixed keys ['tenant', companyId, ...]
    qc.invalidateQueries({ queryKey: ['tenant'] }),
  ])
}

/** After attendance marks change (bulk save or request approve). */
export function invalidateAfterAttendance(qc: QueryClient) {
  return invalidateKeys(qc, [
    ['attendance'],
    ['dashboard'],
    ['salary-list'],
    ['salary'],
    ['emp-history'],
    ['admin-requests'],
  ])
}

/** After employee create / edit / toggle. */
export function invalidateAfterEmployee(qc: QueryClient) {
  return invalidateKeys(qc, [
    ['employees'],
    ['dashboard'],
    ['salary-list'],
    ['attendance'],
  ])
}

/** After salary / advance edits. */
export function invalidateAfterSalary(qc: QueryClient) {
  return invalidateKeys(qc, [
    ['salary'],
    ['salary-list'],
    ['employees'],
    ['dashboard'],
  ])
}

/** After attendance type / cycle settings change. */
export function invalidateAfterAttendanceSettings(qc: QueryClient) {
  return invalidateKeys(qc, [
    ['attendance-settings'],
    ['attendance'],
    ['salary-list'],
    ['salary'],
  ])
}

/** After leave-bonus rule save / compute. */
export function invalidateAfterLeaveBonus(qc: QueryClient) {
  return invalidateKeys(qc, [
    ['leave-bonus-rules'],
    ['emp-history'],
    ['emp-leave-bonus'],
  ])
}

/** After expense trip / fund / line changes. */
export function invalidateAfterExpense(qc: QueryClient, tripId?: string) {
  const keys: string[][] = [
    ['expenses'],
    ['emp-expenses'],
  ]
  if (tripId) {
    keys.push(['expense', tripId], ['emp-expense', tripId])
  } else {
    keys.push(['expense'], ['emp-expense'])
  }
  return invalidateKeys(qc, keys)
}

/** After warehouse create / edit / toggle. */
export function invalidateAfterWarehouse(qc: QueryClient) {
  return invalidateKeys(qc, [
    ['warehouses'],
    ['employees'],
    ['dashboard'],
    ['salary-list'],
    ['admin-requests'],
    ['expenses'],
    ['attendance'],
    ['team'],
  ])
}
