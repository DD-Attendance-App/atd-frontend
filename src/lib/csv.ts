/** RFC 4180-style CSV parser for holiday import and other quoted tabular files. */

export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let i = 0
  let quoted = false

  const pushField = () => {
    row.push(field)
    field = ''
  }
  const pushRow = () => {
    if (row.length === 1 && row[0] === '' && field === '') {
      row = []
      return
    }
    rows.push(row)
    row = []
  }

  while (i < input.length) {
    const ch = input[i]
    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        quoted = false
        i += 1
        continue
      }
      field += ch
      i += 1
      continue
    }
    if (ch === '"') {
      quoted = true
      i += 1
      continue
    }
    if (ch === ',') {
      pushField()
      i += 1
      continue
    }
    if (ch === '\r') {
      pushField()
      pushRow()
      i += input[i + 1] === '\n' ? 2 : 1
      continue
    }
    if (ch === '\n') {
      pushField()
      pushRow()
      i += 1
      continue
    }
    field += ch
    i += 1
  }
  if (quoted) throw new Error('CSV contains an unclosed quoted field')
  if (field !== '' || row.length) {
    pushField()
    pushRow()
  }
  return rows.filter(cells => cells.some(cell => cell.trim() !== ''))
}

export type HolidayCsvRow = {
  holiday_date: string
  name: string
  kind: string
  region_code: string | null
  warehouse_id: string | null
}

const HOLIDAY_HEADERS = ['holiday_date', 'name', 'kind', 'region_code', 'warehouse_id']

export function parseHolidayCsv(text: string): HolidayCsvRow[] {
  const rows = parseCsv(text)
  if (!rows.length) throw new Error('CSV file is empty')
  const header = rows[0].map(cell => cell.trim().toLowerCase())
  const hasHeader = header.includes('holiday_date')
  if (hasHeader) {
    if (header[0] !== 'holiday_date' || header[1] !== 'name') {
      throw new Error('CSV header must start with holiday_date,name')
    }
  }
  const body = hasHeader ? rows.slice(1) : rows
  if (!body.length) throw new Error('CSV has no holiday rows')
  return body.map((cells, index) => {
    const holiday_date = (cells[0] ?? '').trim()
    const name = (cells[1] ?? '').trim()
    const kind = (cells[2] ?? '').trim() || 'custom'
    const region_code = (cells[3] ?? '').trim() || null
    const warehouse_id = (cells[4] ?? '').trim() || null
    if (!/^\d{4}-\d{2}-\d{2}$/.test(holiday_date) || !name) {
      throw new Error(`CSV row ${index + (hasHeader ? 2 : 1)} is invalid`)
    }
    return { holiday_date, name, kind, region_code, warehouse_id }
  })
}

export { HOLIDAY_HEADERS }
