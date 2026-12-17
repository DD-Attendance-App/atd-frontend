import { useEffect, useState } from 'react'
import { CalendarCheck, Download, Smartphone, X } from 'lucide-react'
import type { ReleaseManifest } from '../../lib/releases/manifest'
import { isNativeApp } from '../../lib/platform'
import type { AppVersionInfo } from '../../plugins/attivro-app-update'
import { AttivroAppUpdate } from '../../plugins/attivro-app-update'
import { remindUpdateLater, setUpdateDialogOpen } from '../../lib/releases/update-service'
import { ModalPortal } from '../ModalPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'

function formatBytes(n?: number) {
  if (n == null || !Number.isFinite(n) || n <= 0) return 'Unknown size'
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

type Props = {
  open: boolean
  mandatory: boolean
  installed: AppVersionInfo
  release: ReleaseManifest
  onClose: () => void
}

export function AppUpdateDialog({ open, mandatory, installed, release, onClose }: Props) {
  useModalNativeBack(open && !mandatory, onClose)
  const [phase, setPhase] = useState<'prompt' | 'downloading' | 'install' | 'error'>('prompt')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [apkPath, setApkPath] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      setPhase('prompt')
      setProgress(0)
      setError('')
      setApkPath(null)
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
    }).then(h => { remove = () => void h.remove() })
    return () => remove?.()
  }, [open])

  function handleLater() {
    if (!mandatory) {
      remindUpdateLater(release.versionCode)
      onClose()
    }
  }

  async function handleUpdate() {
    setError('')
    setPhase('downloading')
    setProgress(0)
    let path: string | null = null
    try {
      const dl = await AttivroAppUpdate.downloadApk({
        url: release.apkUrl,
        fileName: release.apkFileName,
      })
      path = dl.path
      const verify = await AttivroAppUpdate.verifyApk({
        path: dl.path,
        packageName: release.packageName,
        versionCode: release.versionCode,
        sha256: release.sha256 ?? dl.sha256,
        signingCertSha256: release.signingCertSha256,
      })
      if (!verify.ok) {
        await AttivroAppUpdate.deleteApk({ path: dl.path })
        throw new Error(
          verify.reason === 'signing_mismatch'
            ? 'This update is not signed with the expected Attivro key.'
            : verify.reason === 'checksum_mismatch'
              ? 'Downloaded file failed integrity check. Try again.'
              : 'This update package is not compatible with your app.',
        )
      }
      setApkPath(dl.path)
      setPhase('install')
      await AttivroAppUpdate.installApk({ path: dl.path })
    } catch (e) {
      if (path) await AttivroAppUpdate.deleteApk({ path }).catch(() => {})
      setError(e instanceof Error ? e.message : 'Update failed')
      setPhase('error')
    }
  }

  async function handleCancelDownload() {
    await AttivroAppUpdate.cancelDownload().catch(() => {})
    if (apkPath) await AttivroAppUpdate.deleteApk({ path: apkPath }).catch(() => {})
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
                <span>{progress >= 0 ? `${progress}%` : 'Downloading…'}</span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => void handleCancelDownload()}>
                  Cancel
                </button>
              </div>
            )}

            {phase === 'error' && <div className="alert alert--warn">{error}</div>}

            {phase === 'install' && (
              <p className="text-muted app-update-dialog__hint">
                When Android prompts you, allow this app to install updates. Your sign-in and data stay intact.
              </p>
            )}

            <UpdateDialogActions
              phase={phase}
              mandatory={mandatory}
              onLater={handleLater}
              onUpdate={() => void handleUpdate()}
              onRetry={() => void handleUpdate()}
            />

            <p className="text-muted app-update-dialog__fallback">
              Prefer the browser?{' '}
              <a
                href={isNativeApp() ? '#/download' : '/download'}
                onClick={() => onClose()}
              >
                Open the download page
              </a>
            </p>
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
}: {
  phase: 'prompt' | 'downloading' | 'install' | 'error'
  mandatory: boolean
  onLater: () => void
  onUpdate: () => void
  onRetry: () => void
}) {
  if (phase === 'downloading') return null
  return (
    <div className="app-update-dialog__actions">
      {phase === 'error' ? (
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          <Download size={18} /> Retry download
        </button>
      ) : (
        <button type="button" className="btn btn--primary" onClick={onUpdate}>
          <Smartphone size={18} /> Update now
        </button>
      )}
      {!mandatory && phase !== 'install' && (
        <button type="button" className="btn btn--ghost" onClick={onLater}>
          Remind me later
        </button>
      )}
    </div>
  )
}