import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(resolve(import.meta.dirname, 'EmployeesAdminSheets.tsx'), 'utf8')

describe('web employee edit PIN', () => {
  it('desktop dialog shows PIN status and change/set actions instead of a blank keep field', () => {
    expect(src).toContain('DesktopPinSection')
    expect(src).toContain('Change PIN')
    expect(src).toContain('Set PIN')
    expect(src).toContain('PIN set')
    expect(src).toContain('atd-employee-login-pin-confirm')
    expect(src).not.toMatch(/leave blank to keep/)
    expect(src).not.toMatch(/existingPin|plaintext/)
  })
})
