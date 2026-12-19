import { useEffect, useState } from 'react'
import { RefreshCw, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  checkForAppUpdate,
  getInstalledAppVersion,
  getUpdateCheckSnapshot,
  isAndroidInAppUpdatesEnabled,
  subscribeUpdateChecks,
  subscribeUpdateSnapshot,
  type UpdateCheckResult,
} from '../../lib/releases/update-service'
import { isNativeApp } from '../../lib/platform'

function formatCheckedAt(ms: number | null): string {
  if (ms == null) return 'Never'
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(ms)
  } catch {
    return new Date(ms).toLocaleString()
  }
}

export function AppUpdateSettingsPanel() {
  const [versionName, setVersionName] = useState('…')
  const [versionCode, setVersionCode] = useState<number | null>(null)
  const [statusLabel, setStatusLabel] = useState(getUpdateCheckSnapshot().statusLabel)
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(getUpdateCheckSnapshot().lastCheckedAt)
  const [latestLabel, setLatestLabel] = useState('—')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!isAndroidInAppUpdatesEnabled()) return
    void getInstalledAppVersion().then(v => {
      setVersionName(v.versionName)
      setVersionCode(v.versionCode)
    })
  }, [])

  useEffect(() => {
    if (!isAndroidInAppUpdatesEnabled()) return

    const unsubSnap = subscribeUpdateSnapshot(snap => {
      setStatusLabel(snap.statusLabel)
      setLastCheckedAt(snap.lastCheckedAt)
      if (snap.latestRelease) {
        setLatestLabel(`${snap.latestRelease.versionName} (build ${snap.latestRelease.versionCode})`)
      }
    })

    const unsubCheck = subscribeUpdateChecks((result: UpdateCheckResult) => {
      if (result.status === 'up_to_date') {
        setToast('You are on the latest Attivro build.')
      } else if (result.status === 'skipped_channel') {
        setToast(result.message)
      } else if (result.status === 'error') {
        setToast(result.message)
      } else if (result.status === 'update_available') {
        setToast(`Update ${result.release.versionName} is available.`)
      } else if (result.status === 'unavailable') {
        setToast('Update checking is not available in this build.')
      }
    })

    return () => {
      unsubSnap()
      unsubCheck()
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4500)
    return () => clearTimeout(t)
  }, [toast])

  const androidUpdates = isAndroidInAppUpdatesEnabled()

  async function checkNow() {
    if (!androidUpdates) return
    setBusy(true)
    try {
      await checkForAppUpdate({ manual: true })
    } finally {
      setTimeout(() => setBusy(false), 600)
    }
  }

  if (!androidUpdates) {
    return (
      <div className="panel glass-card pref-section app-update-settings">
        <div className="panel__head pref-section__head">App updates</div>
        <div className="panel__body appearance-stack">
          <p className="text-muted" style={{ margin: 0, lineHeight: 1.5, fontSize: '0.875rem' }}>
            In-app updates are available in the signed Android app. This browser session cannot install APK updates.
            Download the Android build to receive release notifications inside Attivro.
          </p>
          <Link to="/download" className="btn btn--secondary">
            <Smartphone size={16} /> Android download & release info
          </Link>
        </div>
      </div>
    )
  }

  const native = isNativeApp()

  return (
    <div className={`panel glass-card app-update-settings${native ? ' app-update-settings--native' : ''}`}>
      <div className="panel__head">App updates</div>
      <div className="panel__body appearance-stack">
        <dl className="app-update-settings__grid">
          <div>
            <dt>Installed version</dt>
            <dd>{versionName}</dd>
          </div>
          <div>
            <dt>Installed build</dt>
            <dd>{versionCode != null ? versionCode : '…'}</dd>
          </div>
          <div>
            <dt>Latest available</dt>
            <dd>{latestLabel}</dd>
          </div>
          <div>
            <dt>Update status</dt>
            <dd>{statusLabel}</dd>
          </div>
          <div className="app-update-settings__wide">
            <dt>Last checked</dt>
            <dd>{formatCheckedAt(lastCheckedAt)}</dd>
          </div>
        </dl>

        <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => void checkNow()}>
          <RefreshCw size={16} className={busy ? 'spin' : undefined} /> Check for updates
        </button>

        {toast && (
          <p role="status" className="text-muted" style={{ margin: 0 }} aria-live="polite">
            {toast}
          </p>
        )}

        <p className="text-muted app-update-dialog__hint">
          <Smartphone size={14} style={{ verticalAlign: 'middle' }} /> Attivro checks for updates when you open or
          return to the app. If install is blocked, enable &quot;Install unknown apps&quot; for Attivro, or use{' '}
          <Link to="/download">the download page</Link>.
        </p>
      </div>
    </div>
  )
}