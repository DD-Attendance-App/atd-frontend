const STORAGE_KEY = 'atd-report-downloads'
const MAX = 25

export type ReportDownloadRecord = {
  id: string
  type: string
  typeLabel: string
  month: number
  year: number
  warehouseLabel: string
  filename: string
  savedTo?: string
  via: 'share' | 'anchor' | 'filesystem'
  at: string
}

function load(): ReportDownloadRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ReportDownloadRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function save(list: ReportDownloadRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX)))
}

export function listReportDownloads(): ReportDownloadRecord[] {
  return load()
}

export function pushReportDownload(entry: Omit<ReportDownloadRecord, 'id' | 'at'> & { at?: string }) {
  const row: ReportDownloadRecord = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: entry.at ?? new Date().toISOString(),
  }
  save([row, ...load()])
  return row
}

export function clearReportDownloads() {
  localStorage.removeItem(STORAGE_KEY)
}