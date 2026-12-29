import { useState } from 'react'
import { useAuth } from '../../../auth/AuthContext'
import { apiDownload, apiFetch } from '../../../lib/api'

export function useEmployeeBulkImport(onImported: () => void) {
  const { adminToken } = useAuth()
  const [importMsg, setImportMsg] = useState('')

  async function onImportPreview(file: File) {
    if (!adminToken) return
    const fd = new FormData()
    fd.append('file', file)
    const res = await apiFetch<{
      preview: { row: number; emp_code: string; status: string; message?: string }[]
      summary: Record<string, number>
    }>('/api/admin/employees/import/preview', { method: 'POST', body: fd, token: adminToken })
    const errLines = res.preview
      .filter(r => r.status === 'error')
      .slice(0, 5)
      .map(r => `Row ${r.row} (${r.emp_code}): ${r.message}`)
    setImportMsg(
      `Preview: ${res.summary.ok} ok, ${res.summary.duplicate} duplicate, ${res.summary.error} errors.${
        errLines.length ? ` ${errLines.join('; ')}` : ''
      }`,
    )
    const ok = res.preview.filter(r => r.status === 'ok')
    if (ok.length && window.confirm(`Import ${ok.length} new employees?`)) {
      await apiFetch('/api/admin/employees/import/confirm', {
        method: 'POST',
        token: adminToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: ok }),
      })
      setImportMsg(`Imported ${ok.length} employees.`)
      onImported()
    }
  }

  function downloadTemplate() {
    if (adminToken) void apiDownload('/api/admin/employees/import/template', adminToken, 'employee_import_template.xlsx')
      .catch(err => setImportMsg(err.message))
  }

  return { importMsg, onImportPreview, downloadTemplate }
}
