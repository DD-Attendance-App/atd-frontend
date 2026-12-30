export type DownloadPortal = 'platform' | 'company' | 'employee'

const KEY = 'attivro-download-portal'

export function rememberDownloadPortal(portal: DownloadPortal) {
  try {
    sessionStorage.setItem(KEY, portal)
  } catch {
    /* private mode */
  }
}

export function readDownloadPortal(): DownloadPortal | null {
  try {
    const v = sessionStorage.getItem(KEY)
    return v === 'platform' || v === 'company' || v === 'employee' ? v : null
  } catch {
    return null
  }
}