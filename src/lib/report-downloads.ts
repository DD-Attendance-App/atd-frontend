import { companyStorageKey, getActiveCompanyIdSafe } from './tenant-storage'

const BASE_KEY = 'atd-report-downloads'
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
  via: 'share' | 'anchor' | 'filesystem' | 'saf'
  at: string
  companyId?: string | null
}

function storageKey() {
  return companyStorageKey(BASE_KEY, getActiveCompanyIdSafe())
}

function load(): ReportDownloadRecord[] {
  try {
    const raw = localStorage.getItem(storageKey())
    if (!raw) return []
    const parsed = JSON.parse(raw) as ReportDownloadRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function save(list: ReportDownloadRecord[]) {
  localStorage.setItem(storageKey(), JSON.stringify(list.slice(0, MAX)))
}

export function listReportDownloads(): ReportDownloadRecord[] {
  return load()
}

export function pushReportDownload(entry: Omit<ReportDownloadRecord, 'id' | 'at'> & { at?: string }) {
  const row: ReportDownloadRecord = {
    ...entry,
    companyId: getActiveCompanyIdSafe(),
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: entry.at ?? new Date().toISOString(),
  }
  save([row, ...load()])
  return row
}

export function clearReportDownloads() {
  localStorage.removeItem(storageKey())
}

/** Remove report history for a company (tenant switch). */
export function clearReportDownloadsForCompany(companyId: string | null | undefined) {
  localStorage.removeItem(companyStorageKey(BASE_KEY, companyId))
}
