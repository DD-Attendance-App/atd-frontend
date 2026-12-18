import { useEffect, useRef, useState } from 'react'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { CalendarCheck, Download, ExternalLink, Settings, Smartphone, X } from 'lucide-react'
import type { ReleaseManifest } from '../../lib/releases/manifest'
import { getInstalledAppVersion, isAndroidInAppUpdatesEnabled } from '../../lib/releases/update-service'
import { isNativeApp } from '../../lib/platform'
import type { AppVersionInfo } from '../../plugins/attivro-app-update'
import { AttivroAppUpdate } from '../../plugins/attivro-app-update'
import { remindUpdateLater, setUpdateDialogOpen } from '../../lib/releases/update-service'
import { ModalPortal } from '../ModalPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'

const PENDING_INSTALL_KEY = 'attivro_pending_install_v1'

function formatBytes(n?: number) {
  if (n == null || !Number.isFinite(n) || n <= 0) return '—'
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function verifyFailureMessage(reason?: string) {
  switch (reason) {
    case 'signing_mismatch':
      return 'This update is not signed with the same certificate as your installed app. Do not install it — contact support.'
    case 'checksum_mismatch':
      return 'The download failed integrity verification. The file may be corrupted — try again or use Download via browser.'
    case 'package_mismatch':
      return 'This APK is not for Attivro (wrong package name).'
    case 'version_mismatch':
    case 'downgrade_blocked':
      return 'This update package version does not match the published release.'
    case 'invalid_apk':
      return 'The downloaded file is not a valid APK.'
    default:
      return 'This update package is not compatible with your installed app.'
  }
}

function mapInstallError(message: string) {
  const m = message.toLowerCase()
  if (m.includes('cancel')) return 'Download was cancelled.'
  if (m.includes('http')) return 'Network error while downloading. Check your connection and retry.'
  if (m.includes('storage') || m.includes('space')) return 'Not enough storage to download the update. Free space and retry.'
  if (m.includes('untrusted')) return 'The download URL is not from the trusted Attivro release host.'
  return message || 'Update failed'
}

type Phase =
  | 'prompt'
  | 'downloading'
  | 'verifying'
  | 'need_permission'
  | 'installing'
  | 'await_installer'
  | 'success'
  | 'error'

type Props = {
  open: boolean
  mandatory: boolean
  installed: AppVersionInfo
  release: ReleaseManifest
  onClose: () => void
}

function phaseAllowsDismiss(p: Phase) {
  return p !== 'downloading' && p !== 'verifying' && p !== 'installing' && p !== 'success'
}

export function AppUpdateDialog({ open, mandatory, installed, release, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('prompt')
  useModalNativeBack(open && !mandatory && phaseAllowsDismiss(phase), onClose)
  const [progress, setProgress] = useState(0)
  const [loadedBytes, setLoadedBytes] = useState(0)
  const [totalBytes, setTotalBytes] = useState(0)
  const [error, setError] = useState('')
  const [apkPath, setApkPath] = useState<string | null>(null)
  const installingRef = useRef(false)

  useEffect(() => {
    if (!open) {
      setPhase('prompt')
      setProgress(0)
      setLoadedBytes(0)
      setTotalBytes(0)
      setError('')
      setApkPath(null)
      installingRef.current = false
      setUpdateDialogOpen(false)
      return
    }
    setUpdateDialogOpen(true)
  }, [open])

  useEffect(() => {
    if (!open) return
    let remove: (() => void) | undefined
    void AttivroAppUpdate.addListener('downloadProgress', (p) => {
      if (p.percent >= 0) setProgress(Math.min(100, Math.round(p.percent)))
      setLoadedBytes(p.loaded)
      if (p.total > 0) setTotalBytes(p.total)
    }).then(h => { remove = () => void h.remove() })
    return () => remove?.()
  }, [open])

  useEffect(() => {
    if (!open || !isAndroidInAppUpdatesEnabled()) return
    const pendingRaw = sessionStorage.getItem(PENDING_INSTALL_KEY)
    if (!pendingRaw) return
    try {
      const pending = JSON.parse(pendingRaw) as { versionCode: number; path?: string }
      if (pending.versionCode === release.versionCode) {
        setPhase('await_installer')
        if (pending.path) setApkPath(pending.path)
      }
    } catch {
      sessionStorage.removeItem(PENDING_INSTALL_KEY)
    }
  }, [open, release.versionCode])

  useEffect(() => {
    if (!open) return
    let remove: (() => void) | undefined
    void App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) return
      void (async () => {
        const pending = sessionStorage.getItem(PENDING_INSTALL_KEY)
        if (!pending && phase !== 'await_installer' && phase !== 'need_permission') return
        try {
          const current = await getInstalledAppVersion()
          if (current.versionCode >= release.versionCode) {
            sessionStorage.removeItem(PENDING_INSTALL_KEY)
            const path = apkPath
            if (path) await AttivroAppUpdate.deleteApk({ path }).catch(() => {})
            setPhase('success')
            setError('')
            return
          }
          if (phase === 'await_installer' || pending) {
            const cap = await AttivroAppUpdate.getInstallCapability()
            if (cap.needsPermission) {
              setPhase('need_permission')
              setError(
                'Allow Attivro to install updates from this app in Android settings, then return here and tap Continue install.',
              )
              return
            }
            setError(
              'Installation did not finish. You may have cancelled the installer, or your device may have blocked the app (Play Protect, Samsung Auto Blocker, or work policy). Try again or use Download via browser.',
            )
            setPhase('error')
          }
        } catch {
          /* ignore */
        }
      })()
    }).then(h => { remove = () => void h.remove() })
    return () => remove?.()
  }, [open, release.versionCode, apkPath, phase])

  function handleLater() {
    if (!mandatory) {
      remindUpdateLater(release.versionCode)
      onClose()
    }
  }

  async function openBrowserDownload() {
    try {
      if (isNativeApp()) {
        await Browser.open({ url: release.apkUrl })
      } else {
        window.open(release.apkUrl, '_blank', 'noopener,noreferrer')
      }
    } catch {
      window.location.hash = '#/download'
    }
    if (!mandatory) onClose()
  }

  async function openInstallSettings() {
    await AttivroAppUpdate.openInstallPermissionSettings()
    setPhase('need_permission')
    setError(
      'Turn on Allow from this source for Attivro, then return to this screen and tap Continue install.',
    )
  }

  async function launchInstall(path: string) {
    if (installingRef.current) return
    installingRef.current = true
    setError('')
    setPhase('installing')
    try {
      const cap = await AttivroAppUpdate.getInstallCapability()
      if (cap.needsPermission) {
        setPhase('need_permission')
        setError('Android requires permission before Attivro can install updates.')
        return
      }
      const result = await AttivroAppUpdate.installApk({ path })
      if (result.needsPermission) {
        setPhase('need_permission')
        setError('Allow install permission for Attivro, then tap Continue install.')
        return
      }
      if (!result.launched) {
        throw new Error('Installer could not be opened')
      }
      if (result.status === 'cancelled') {
        sessionStorage.removeItem(PENDING_INSTALL_KEY)
        setError(
          'Installation was cancelled on the Android installer screen. You can tap Retry or use Download via browser.',
        )
        setPhase('error')
        return
      }
      if (result.status === 'failed') {
        sessionStorage.removeItem(PENDING_INSTALL_KEY)
        const code = result.androidResultCode != null ? ` (code ${result.androidResultCode})` : ''
        setError(
          `Android could not complete installation${code}. Check Play Protect, Samsung Auto Blocker, or work policy restrictions, then retry.`,
        )
        setPhase('error')
        return
      }
      sessionStorage.setItem(
        PENDING_INSTALL_KEY,
        JSON.stringify({ versionCode: release.versionCode, path }),
      )
      if (result.status === 'confirmed') {
        setPhase('await_installer')
        return
      }
      setPhase('await_installer')
    } catch (e) {
      setError(mapInstallError(e instanceof Error ? e.message : 'Install failed'))
      setPhase('error')
    } finally {
      installingRef.current = false
    }
  }

  async function continueInstall() {
    if (!apkPath) return
    await launchInstall(apkPath)
  }

  async function handleUpdate() {
    setError('')
    setPhase('downloading')
    setProgress(0)
    setLoadedBytes(0)
    setTotalBytes(release.sizeBytes ?? 0)
    let path: string | null = null
    try {
      const dl = await AttivroAppUpdate.downloadApk({
        url: release.apkUrl,
        fileName: release.apkFileName,
      })
      path = dl.path
      setApkPath(dl.path)
      setTotalBytes(dl.sizeBytes || release.sizeBytes || 0)
      setPhase('verifying')
      const verify = await AttivroAppUpdate.verifyApk({
        path: dl.path,
        packageName: release.packageName,
        versionCode: release.versionCode,
        sha256: release.sha256 ?? dl.sha256,
        signingCertSha256: release.signingCertSha256,
      })
      if (!verify.ok) {
        await AttivroAppUpdate.deleteApk({ path: dl.path })
        throw new Error(verifyFailureMessage(verify.reason))
      }
      const cap = await AttivroAppUpdate.getInstallCapability()
      if (cap.needsPermission) {
        setPhase('need_permission')
        setError(
          'To install updates inside Attivro, Android needs permission to install unknown apps from this app. Tap Open settings, enable it, then Continue install.',
        )
        return
      }
      await launchInstall(dl.path)
    } catch (e) {
      if (path) await AttivroAppUpdate.deleteApk({ path }).catch(() => {})
      setError(mapInstallError(e instanceof Error ? e.message : 'Update failed'))
      setPhase('error')
    }
  }

  async function handleCancelDownload() {
    await AttivroAppUpdate.cancelDownload().catch(() => {})
    if (apkPath) await AttivroAppUpdate.deleteApk({ path: apkPath }).catch(() => {})
    setApkPath(null)
    setPhase('prompt')
    setProgress(0)
  }

  if (!open) return null

  return (
    <ModalPortal>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="app-update-title">
        <button
          type="button"
          className="modal-sheet__backdrop"
          aria-label="Dismiss"
          onClick={mandatory ? undefined : handleLater}
        />
        <div className="modal-sheet__panel app-update-dialog">
          <UpdateDialogHeader mandatory={mandatory} onClose={mandatory ? undefined : handleLater} />
          <div className="modal-sheet__body">
            <VersionRows installed={installed} release={release} />
            <p className="app-update-dialog__notes">{release.releaseNotes}</p>
            <p className="text-muted app-update-dialog__meta">
              Download size: {formatBytes(release.sizeBytes)}
            </p>

            {phase === 'downloading' && (
              <div className="app-update-dialog__progress" aria-live="polite">
                <div className="app-update-dialog__progress-track">
                  <div className="app-update-dialog__progress-bar" style={{ width: `${progress}%` }} />
                </div>
                <span>
                  {progress >= 0 ? `${progress}%` : 'Downloading…'}{' '}
                  ({formatBytes(loadedBytes)}
                  {totalBytes > 0 ? ` / ${formatBytes(totalBytes)}` : ''})
                </span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => void handleCancelDownload()}>
                  Cancel
                </button>
              </div>
            )}

            {(phase === 'verifying' || phase === 'installing') && (
              <p className="text-muted app-update-dialog__hint" aria-live="polite">
                {phase === 'verifying' ? 'Verifying package integrity…' : 'Opening Android installer…'}
              </p>
            )}

            {phase === 'await_installer' && (
              <p className="text-muted app-update-dialog__hint" aria-live="polite">
                Complete the install on the Android system screen. When you return here, Attivro will confirm the new version automatically.
              </p>
            )}

            {phase === 'success' && (
              <div className="alert alert--ok" role="status">
                Update installed successfully. You are now on {release.versionName} (build {release.versionCode}).
              </div>
            )}

            {(phase === 'error' || phase === 'need_permission') && error && (
              <div className="alert alert--warn" role="alert">{error}</div>
            )}

            <UpdateDialogActions
              phase={phase}
              mandatory={mandatory}
              onLater={handleLater}
              onUpdate={() => void handleUpdate()}
              onRetry={() => void handleUpdate()}
              onContinueInstall={() => void continueInstall()}
              onOpenSettings={() => void openInstallSettings()}
              onBrowser={() => void openBrowserDownload()}
              onDone={mandatory ? undefined : onClose}
            />
          </div>
        </div>
      </div>
    </ModalPortal>
  )
}

function UpdateDialogHeader({ mandatory, onClose }: { mandatory: boolean; onClose?: () => void }) {
  return (
    <div className="modal-sheet__head">
      <div className="app-update-dialog__brand">
        <span className="download-app__mark" aria-hidden><CalendarCheck size={22} /></span>
        <div>
          <h2 id="app-update-title" className="modal-sheet__title">Attivro update</h2>
          <p className="modal-sheet__sub">
            {mandatory ? 'This update is required to continue.' : 'A newer version is available.'}
          </p>
        </div>
      </div>
      {!mandatory && onClose && (
        <button type="button" className="btn btn--ghost btn--icon" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
      )}
    </div>
  )
}

function VersionRows({ installed, release }: { installed: AppVersionInfo; release: ReleaseManifest }) {
  return (
    <dl className="app-update-dialog__dl">
      <div>
        <dt>Installed</dt>
        <dd>{installed.versionName} (build {installed.versionCode})</dd>
      </div>
      <div>
        <dt>Latest</dt>
        <dd>{release.versionName} (build {release.versionCode})</dd>
      </div>
    </dl>
  )
}

function UpdateDialogActions({
  phase,
  mandatory,
  onLater,
  onUpdate,
  onRetry,
  onContinueInstall,
  onOpenSettings,
  onBrowser,
  onDone,
}: {
  phase: Phase
  mandatory: boolean
  onLater: () => void
  onUpdate: () => void
  onRetry: () => void
  onContinueInstall: () => void
  onOpenSettings: () => void
  onBrowser: () => void
  onDone?: () => void
}) {
  if (phase === 'downloading' || phase === 'verifying' || phase === 'installing') return null

  if (phase === 'success') {
    return (
      <div className="app-update-dialog__actions">
        <button type="button" className="btn btn--primary" onClick={onDone}>
          Continue
        </button>
      </div>
    )
  }

  if (phase === 'await_installer') {
    return (
      <div className="app-update-dialog__actions">
        <button type="button" className="btn btn--ghost" onClick={onBrowser}>
          <ExternalLink size={18} /> Download via browser
        </button>
      </div>
    )
  }

  if (phase === 'need_permission') {
    return (
      <div className="app-update-dialog__actions">
        <button type="button" className="btn btn--primary" onClick={onOpenSettings}>
          <Settings size={18} /> Open settings
        </button>
        <button type="button" className="btn btn--secondary" onClick={onContinueInstall}>
          <Smartphone size={18} /> Continue install
        </button>
        <button type="button" className="btn btn--ghost" onClick={onBrowser}>
          <ExternalLink size={18} /> Download via browser
        </button>
        {!mandatory && (
          <button type="button" className="btn btn--ghost" onClick={onLater}>
            Remind me later
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="app-update-dialog__actions">
      {phase === 'error' ? (
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          <Download size={18} /> Retry
        </button>
      ) : (
        <button type="button" className="btn btn--primary" onClick={onUpdate}>
          <Smartphone size={18} /> Update now
        </button>
      )}
      <button type="button" className="btn btn--ghost" onClick={onBrowser}>
        <ExternalLink size={18} /> Download via browser
      </button>
      {!mandatory && phase === 'prompt' && (
        <button type="button" className="btn btn--ghost" onClick={onLater}>
          Remind me later
        </button>
      )}
    </div>
  )
}