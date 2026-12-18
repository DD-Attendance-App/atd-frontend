import { describe, expect, it } from 'vitest'
import { ApiError } from './api'
import { validateSpreadsheetBuffer } from './spreadsheet-validation'

describe('spreadsheet export validation', () => {
  it('accepts valid xlsx zip header', () => {
    const buf = new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer
    expect(() => validateSpreadsheetBuffer(buf, 'report.xlsx')).not.toThrow()
  })

  it('rejects JSON error payload masquerading as export', () => {
    const buf = new TextEncoder().encode('{"error":"Unauthorized"}').buffer
    expect(() => validateSpreadsheetBuffer(buf, 'report.xlsx')).toThrow(ApiError)
  })

  it('rejects HTML error pages', () => {
    const buf = new TextEncoder().encode('<!DOCTYPE html><html>error</html>').buffer
    try {
      validateSpreadsheetBuffer(buf, 'payroll.xlsx')
      expect.unreachable('should throw')
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError)
      expect((e as ApiError).message).toMatch(/error page/i)
    }
  })
})