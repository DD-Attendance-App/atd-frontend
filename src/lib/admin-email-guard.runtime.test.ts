import { describe, expect, it } from 'vitest'
import { isAutofillEmployeeCodeInEmailField } from './admin-email-guard'

describe('admin email autofill guard', () => {
  it('allows partial email local parts while typing', () => {
    expect(isAutofillEmployeeCodeInEmailField('gurjar')).toBe(false)
    expect(isAutofillEmployeeCodeInEmailField('yrai')).toBe(false)
    expect(isAutofillEmployeeCodeInEmailField('admin@test.com')).toBe(false)
  })

  it('blocks only obvious employee codes in the email field', () => {
    expect(isAutofillEmployeeCodeInEmailField('EMP001')).toBe(true)
    expect(isAutofillEmployeeCodeInEmailField('emp042')).toBe(true)
  })
})