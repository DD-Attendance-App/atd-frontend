import { describe, expect, it } from 'vitest'
import { parseCsv, parseHolidayCsv } from './csv'

describe('standards-compatible CSV parser', () => {
  it('parses quoted fields, embedded commas and escaped quotes', () => {
    expect(parseCsv('holiday_date,name\n2026-01-01,"Festival, Day 1"\n2026-01-02,"He said ""Hi"""')).toEqual([
      ['holiday_date', 'name'],
      ['2026-01-01', 'Festival, Day 1'],
      ['2026-01-02', 'He said "Hi"'],
    ])
  })

  it('accepts a UTF-8 BOM and both CRLF and LF line endings', () => {
    expect(parseHolidayCsv('\uFEFFholiday_date,name,kind\r\n2026-01-01,New Year,national\n2027-01-01,Founders,custom')).toEqual([
      { holiday_date: '2026-01-01', name: 'New Year', kind: 'national', region_code: null, warehouse_id: null },
      { holiday_date: '2027-01-01', name: 'Founders', kind: 'custom', region_code: null, warehouse_id: null },
    ])
  })

  it('rejects malformed headers and invalid rows', () => {
    expect(() => parseHolidayCsv('name,holiday_date\nDay,2026-01-01')).toThrow(/header/)
    expect(() => parseHolidayCsv('holiday_date,name\nnope,Day')).toThrow(/invalid/)
    expect(() => parseCsv('"unclosed')).toThrow(/unclosed/)
  })
})
