import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { friendlyPermissionLabel, friendlyPermissionList } from './ui/permission-labels'

const root = resolve(import.meta.dirname, '../..')

function read(rel: string) {
  return readFileSync(resolve(root, rel), 'utf8')
}

describe('Phase C Android redesign contracts', () => {
  it('native employee edit uses masked PIN status and confirmation fields', () => {
    const src = read('src/pages/admin/employees/EmployeesAdminSheets.tsx')
    expect(src).toContain('NativePinSection')
    expect(src).toContain('•••• configured')
    expect(src).toContain('atd-employee-login-pin-confirm')
    expect(src).toContain("e.saveMut.mutate('')")
    expect(src).not.toMatch(/existingPin|plaintext/)
  })

  it('attendance automation keeps weekly-off in local draft until Save settings', () => {
    const src = read('src/mobile/app/admin/AttendanceAutomationMobileContent.tsx')
    expect(src).toContain('draftOffs')
    expect(src).toContain('M3Switch')
    expect(src).toContain('M3WeekdayStrip')
    expect(src).toContain('Save settings')
    expect(src).not.toMatch(/saveOffs\.mutate\(/)
    expect(src).toContain('saveOffs.mutateAsync')
  })

  it('attendance register uses bulk/range sheets and sticky save', () => {
    const src = read('src/mobile/app/admin/AttendanceMobileContent.tsx')
    expect(src).toContain('M3BottomSheet')
    expect(src).toContain('Bulk mark')
    expect(src).toContain('Date range')
    expect(src).toContain('markSelected')
    expect(src).toContain('pending')
  })

  it('onboarding uses weekday strip and switches, not stacked weekday buttons', () => {
    const src = read('src/mobile/app/admin/OnboardingMobileContent.tsx')
    expect(src).toContain('M3WeekdayStrip')
    expect(src).toContain('M3Switch')
    expect(src).not.toMatch(/type="checkbox"/)
  })

  it('profile photo uploads via dedicated endpoints with compression', () => {
    const admin = read('src/mobile/app/admin/AdminProfileMobileContent.tsx')
    const emp = read('src/mobile/app/employee/EmployeeProfileMobileContent.tsx')
    const blocks = read('src/mobile/app/shared/ProfileMobileBlocks.tsx')
    expect(admin).toContain('/api/auth/profile/avatar')
    expect(emp).toContain('/api/auth/employee/profile/avatar')
    expect(blocks).toContain('compressImageFile')
    expect(blocks).toContain('M3Avatar')
  })

  it('maps permission codes to human labels', () => {
    expect(friendlyPermissionLabel('attendance')).toBe('Attendance register')
    expect(friendlyPermissionList(['salary', 'reports'])).toContain('Salary & payroll')
  })

  it('android polish remains native-scoped and includes Phase C tokens', () => {
    const css = read('src/styles/android-ui-polish.css')
    expect(css).toMatch(/data-native-android/)
    expect(css).toContain('m3-switch')
    expect(css).toContain('m3-weekstrip')
    expect(css).toContain('m3-profile-hero--center')
    expect(css).not.toMatch(/^html\s*\{/)
  })
})