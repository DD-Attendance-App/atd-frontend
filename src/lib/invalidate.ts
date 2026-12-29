import type { QueryClient } from '@tanstack/react-query'
import { androidUi } from './android-ui'

function invalidateAdmin(qc: QueryClient, company: string, resources: string[], verified?: readonly unknown[]) {
  return qc.invalidateQueries({
    predicate: query => {
      const [scope, tenant, resource] = query.queryKey
      if (scope !== 'tenant' || tenant !== company || !resources.includes(String(resource))) return false
      return !verified || JSON.stringify(query.queryKey) !== JSON.stringify(verified)
    },
  })
}

/** Invalidate one or more query key prefixes (partial match), including tenant-scoped keys. */
export function invalidateKeys(qc: QueryClient, keys: string[][]) {
  return Promise.all([
    ...keys.map(queryKey => qc.invalidateQueries({ queryKey })),
    // P1-C14: also invalidate company-prefixed keys ['tenant', companyId, ...]
    qc.invalidateQueries({ queryKey: ['tenant'] }),
  ])
}

/** After attendance marks change (bulk save or request approve). */
export function invalidateAfterAttendance(qc: QueryClient, company?: string | null, verified?: readonly unknown[]) {
  if (company && androidUi()) {
    return invalidateAdmin(qc, company, ['attendance-day', 'attendance', 'dashboard', 'salary-list', 'salary', 'emp-history', 'admin-requests'], verified)
  }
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
export function invalidateAfterEmployee(qc: QueryClient, company?: string | null) {
  if (company && androidUi()) {
    return invalidateAdmin(qc, company, ['employees', 'emp-history', 'attendance-day', 'attendance', 'dashboard', 'salary-list', 'salary'])
  }
  return invalidateKeys(qc, [
    ['employees'],
    ['dashboard'],
    ['salary-list'],
    ['attendance'],
  ])
}

/** After salary / advance edits. */
export function invalidateAfterSalary(qc: QueryClient, company?: string | null) {
  if (company && androidUi()) {
    return invalidateAdmin(qc, company, ['salary', 'salary-list', 'employees', 'emp-history', 'dashboard', 'attendance-day', 'payroll-settings'])
  }
  return invalidateKeys(qc, [
    ['salary'],
    ['salary-list'],
    ['employees'],
    ['dashboard'],
  ])
}

/** After attendance type / cycle settings change. */
export function invalidateAfterAttendanceSettings(qc: QueryClient, company?: string | null) {
  if (company && androidUi()) {
    return invalidateAdmin(qc, company, ['attendance-settings', 'attendance', 'attendance-day', 'day-kind', 'salary-list', 'salary', 'dashboard', 'missing-att'])
  }
  return invalidateKeys(qc, [
    ['attendance-settings'],
    ['attendance'],
    ['salary-list'],
    ['salary'],
  ])
}

/** After leave-bonus rule save / compute. */
export function invalidateAfterLeaveBonus(qc: QueryClient, company?: string | null) {
  if (company && androidUi()) {
    return invalidateAdmin(qc, company, ['leave-bonus-rules', 'emp-history', 'emp-leave-bonus', 'salary', 'salary-list', 'dashboard'])
  }
  return invalidateKeys(qc, [
    ['leave-bonus-rules'],
    ['emp-history'],
    ['emp-leave-bonus'],
  ])
}

/** After expense trip / fund / line changes. */
export function invalidateAfterExpense(qc: QueryClient, tripId?: string, company?: string | null) {
  if (company && androidUi()) {
    return invalidateAdmin(qc, company, ['expenses', 'expense'])
  }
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
export function invalidateAfterWarehouse(qc: QueryClient, company?: string | null) {
  if (company && androidUi()) {
    return invalidateAdmin(qc, company, ['warehouses', 'employees', 'dashboard', 'salary-list', 'salary', 'admin-requests', 'expenses', 'expense', 'attendance', 'attendance-day', 'day-kind', 'team', 'missing-att', 'holidays', 'weekly-offs'])
  }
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
