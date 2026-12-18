import { describe, expect, it } from 'vitest'
import {
  firstLoginFieldError,
  validateAdminEmailLogin,
  validateEmployeeCode,
  validateEmployeePin,
} from './login-validation'
import { humanizeApiError } from './humanize-api-error'

describe('login validation', () => {
  it('requires email and password', () => {
    const e = validateAdminEmailLogin('', '')
    expect(e.email).toBe('Enter your email address')
    expect(e.password).toBe('Enter your password')
    expect(firstLoginFieldError(e)).toBe('email')
  })

  it('validates email format', () => {
    const e = validateAdminEmailLogin('not-an-email', 'secret')
    expect(e.email).toMatch(/valid email/i)
  })
})

describe('employee login validation', () => {
  it('accepts typical employee codes', () => {
    expect(validateEmployeeCode('EMP001')).toBeUndefined()
  })
  it('rejects email-shaped employee codes', () => {
    expect(validateEmployeeCode('admin@company.com')).toMatch(/email/i)
  })

  it('validates PIN length', () => {
    expect(validateEmployeePin('12')).toMatch(/4–6/)
    expect(validateEmployeePin('1234')).toBeUndefined()
  })
})

describe('humanizeApiError', () => {
  it('maps duplicate profile errors', () => {
    expect(humanizeApiError('duplicate key value violates unique constraint "user_profiles_pkey"')).toMatch(/already set up/i)
  })

  it('maps warehouse code conflicts', () => {
    expect(humanizeApiError('duplicate key value violates unique constraint "uq_warehouses_company_code"')).toMatch(/site code/i)
  })
})