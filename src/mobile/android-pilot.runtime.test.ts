import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it } from 'vitest'
import { adminQueryKey } from '../lib/android-ui'
import { invalidateAfterAttendance, invalidateAfterEmployee } from '../lib/invalidate'
import { groupedPermissions } from './ui/permission-labels'

const admin = { id: 'a', role: 'admin', permissions: ['attendance:edit'], company_id: 'tenant' }

describe('Android pilot scope', () => {
  afterEach(() => {
    delete document.documentElement.dataset.native
    delete document.documentElement.dataset.nativeAndroid
  })

  it('scopes reads and only invalidates affected resources', async () => {
    document.documentElement.dataset.native = 'true'
    document.documentElement.dataset.nativeAndroid = 'true'
    const qc = new QueryClient()
    const key = adminQueryKey(admin, 'attendance-day', 'site', 'today')
    const salary = adminQueryKey(admin, 'salary-list', 12, 2026, 'site')
    const other = adminQueryKey({ ...admin, company_id: 'other' }, 'salary-list', 12, 2026, 'site')
    const warehouses = adminQueryKey(admin, 'warehouses')
    expect(key).not.toEqual(adminQueryKey({ ...admin, id: 'b' }, 'attendance-day', 'site', 'today'))
    expect(key).not.toEqual(adminQueryKey({ ...admin, permissions: [] }, 'attendance-day', 'site', 'today'))
    for (const item of [key, salary, other, warehouses]) qc.setQueryData(item, {})
    await invalidateAfterAttendance(qc, 'tenant', key)
    expect(qc.getQueryState(key)?.isInvalidated).toBe(false)
    expect(qc.getQueryState(salary)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(other)?.isInvalidated).toBe(false)
    expect(qc.getQueryState(warehouses)?.isInvalidated).toBe(false)
    await invalidateAfterEmployee(qc, 'tenant')
    expect(qc.getQueryState(key)?.isInvalidated).toBe(true)
    qc.clear()
  })

  it('retains the existing browser query keys', () => {
    expect(adminQueryKey(admin, 'salary', 1)).toEqual(['tenant', 'tenant', 'salary', 1])
  })

  it('groups permission actions and retains unknown features', () => {
    expect(groupedPermissions(['attendance:view', 'attendance:edit', 'org:manage', 'custom_tool:review'])).toEqual([
      { label: 'Attendance register', actions: ['View', 'Edit'] },
      { label: 'Company & sites', actions: ['Manage'] },
      { label: 'Custom Tool', actions: ['Review'] },
    ])
  })
})
