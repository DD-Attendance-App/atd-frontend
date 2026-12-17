import { useEffect, useState } from 'react'
import { RefreshCw, Smartphone } from 'lucide-react'
import { getInstalledAppVersion, isAndroidInAppUpdatesEnabled } from '../../lib/releases/update-service'

export function AppUpdateSettingsPanel() {
  const [installed, setInstalled] = useState<string>('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!isAndroidInAppUpdatesEnabled()) return
    void getInstalledAppVersion().then(v => {
      setInstalled(`${v.versionName} (build ${v.versionCode})`)
    })
  }, [])

  if (!isAndroidInAppUpdatesEnabled()) return null

  function checkNow() {
    setBusy(true)
    window.dispatchEvent(new Event('attivro:check-updates'))
    setTimeout(() => setBusy(false), 800)
  }

  return (
    <div className="panel glass-card">
      <div className="panel__head">App updates</div>
      <div className="panel__body appearance-stack">
        <p className="text-muted">
          Installed: <strong>{installed || '…'}</strong>
        </p>
        <p className="text-muted">
          Attivro checks for updates on launch and when you return to the app. You stay signed in when you update.
        </p>
        <button type="button" className="btn btn--secondary" disabled={busy} onClick={checkNow}>
          <RefreshCw size={16} /> Check for updates
        </button>
        <p className="text-muted app-update-dialog__hint">
          <Smartphone size={14} style={{ verticalAlign: 'middle' }} /> If install is blocked, enable
          &quot;Install unknown apps&quot; for Attivro in Android settings, or use the website download page.
        </p>
      </div>
    </div>
  )
}