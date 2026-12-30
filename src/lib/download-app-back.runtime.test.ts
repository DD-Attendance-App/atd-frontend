import { describe, expect, it } from 'vitest'
import { downloadAppBackHref, downloadAppBackLabel } from './download-app-back'

describe('downloadAppBack', () => {
  it('returns sign-in for guests', () => {
    expect(downloadAppBackHref(null, null)).toBe('/')
    expect(downloadAppBackLabel(null, null)).toBe('Back to sign in')
  })

  it('returns admin settings when signed in as admin', () => {
    const admin = { id: '1', role: 'admin', permissions: [] }
    expect(downloadAppBackHref(admin, null)).toBe('/admin/settings/about')
    expect(downloadAppBackLabel(admin, null)).toBe('Back to settings')
  })

  it('returns platform settings when portal hint is platform', () => {
    const admin = { id: '1', role: 'super_admin', is_super_admin: true, permissions: [] }
    expect(downloadAppBackHref(admin, null, 'platform')).toBe('/platform/settings/about')
    expect(downloadAppBackLabel(admin, null, 'platform')).toBe('Back to platform settings')
  })

  it('falls back to platform settings for super admin without an active company', () => {
    const admin = { id: '1', role: 'super_admin', is_super_admin: true, permissions: [] }
    expect(downloadAppBackHref(admin, null)).toBe('/platform/settings/about')
  })

  it('returns employee settings when signed in as employee', () => {
    const employee = { id: '1', emp_code: 'E1', name: 'Test', role: 'employee' as const }
    expect(downloadAppBackHref(null, employee)).toBe('/employee/settings/about')
  })
})