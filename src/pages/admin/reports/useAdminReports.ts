import { useMemo, useState } from 'react'
import {
  Calendar, Download, FileSpreadsheet, IndianRupee, Settings2, Wallet,
} from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { ApiError, apiDownload, type NativeExportMode } from '../../../lib/api'
import {
  clearReportDownloads,
  listReportDownloads,
  pushReportDownload,
  type ReportDownloadRecord,
} from '../../../lib/report-downloads'
import { isNativeApp } from '../../../lib/platform'
import { useWarehouse } from '../../../lib/warehouse'

export const ADMIN_REPORTS = [
  { type: 'salary', label: 'Salary sheet', desc: 'Payable, advances, bank details', icon: Wallet, color: '#0d9488' },
  { type: 'attendance', label: 'Attendance report', desc: 'Day grid + salary + advances', icon: Calendar, color: '#2563EB' },
  { type: 'amounts', label: 'Day amounts', desc: 'Per-day value from custom types', icon: IndianRupee, color: '#0891b2' },
  { type: 'advances', label: 'Advances register', desc: 'Advance payments & status', icon: FileSpreadsheet, color: '#7C3AED' },
  { type: 'settings', label: 'Attendance types', desc: 'Custom codes & calc rules', icon: Settings2, color: '#D97706' },
  { type: 'full', label: 'Full pack', desc: 'Attendance + Salary + Advances', icon: Download, color: '#64748b' },
] as const

function labelForType(type: string) {
  return ADMIN_REPORTS.find(r => r.type === type)?.label ?? type
}

export function viaLabel(via: ReportDownloadRecord['via']) {
  if (via === 'saf') return 'Saved to device'
  if (via === 'filesystem') return 'Saved in app cache'
  if (via === 'share') return 'Share sheet'
  return 'Browser download'
}

export function useAdminReports() {
  const { adminToken } = useAuth()
  const { warehouses, activeWarehouseId, warehouseLabel, setActiveWarehouseId } = useWarehouse()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [loading, setLoading] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [history, setHistory] = useState(() => listReportDownloads())

  const years = useMemo(() => [year - 1, year, year + 1], [year])
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), [])

  async function exportReport(type: string, nativeMode: NativeExportMode = 'save') {
    if (!adminToken) {
      setMsg('Not signed in')
      return
    }
    setLoading(`${type}:${nativeMode}`)
    setMsg('')
    try {
      const qs = new URLSearchParams({ type, month: String(month), year: String(year) })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      const fallback = `Attivro_${type}_${year}_${month}.xlsx`
      const result = await apiDownload(`/api/admin/reports?${qs}`, adminToken, fallback, { nativeMode })
      pushReportDownload({
        type,
        typeLabel: labelForType(type),
        month,
        year,
        warehouseLabel,
        filename: result.filename,
        savedTo: result.savedTo,
        via: result.via,
      })
      setHistory(listReportDownloads())
      if (result.via === 'saf') setMsg('Spreadsheet saved to the folder you chose.')
      else if (result.via === 'share') setMsg('Choose Downloads, Drive, or another app in the share sheet.')
      else if (isNativeApp()) setMsg('Export ready.')
      else setMsg('Download started — check your Downloads folder.')
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Export failed')
    } finally {
      setLoading(null)
      setTimeout(() => setMsg(''), 8000)
    }
  }

  function clearHistory() {
    clearReportDownloads()
    setHistory([])
  }

  return {
    warehouses,
    activeWarehouseId,
    warehouseLabel,
    setActiveWarehouseId,
    month,
    setMonth,
    year,
    setYear,
    years,
    months,
    loading,
    msg,
    history,
    exportReport,
    clearHistory,
    reports: ADMIN_REPORTS,
  }
}