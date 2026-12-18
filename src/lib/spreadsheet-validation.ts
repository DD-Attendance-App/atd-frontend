import { ApiError } from './api-error'

export function validateSpreadsheetBuffer(buffer: ArrayBuffer, filename: string) {
  const looksLikeExcel =
    /\.xlsx$/i.test(filename)
  if (!looksLikeExcel) return
  const head = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength))
  const isZip = head.length >= 2 && head[0] === 0x50 && head[1] === 0x4b
  if (isZip) return
  const peek = new TextDecoder().decode(buffer.slice(0, Math.min(280, buffer.byteLength)))
  const trimmed = peek.trimStart()
  if (trimmed.startsWith('{') || trimmed.startsWith('<')) {
    throw new ApiError(
      'Server returned an error page instead of an Excel file. Sign in again or retry.',
      0,
    )
  }
  throw new ApiError('Downloaded file is not a valid Excel workbook (.xlsx).', 0)
}

export async function assertSpreadsheetBlob(blob: Blob, filename: string) {
  const looksLikeExcel =
    /\.xlsx$/i.test(filename)
    || blob.type.includes('spreadsheet')
    || blob.type.includes('excel')
  if (!looksLikeExcel) return
  const buffer = await blob.arrayBuffer()
  validateSpreadsheetBuffer(buffer, filename)
}