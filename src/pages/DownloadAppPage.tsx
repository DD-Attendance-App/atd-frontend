import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarCheck, Download, Smartphone } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { downloadAppBackHref, downloadAppBackLabel } from '../lib/download-app-back'
import { readDownloadPortal } from '../lib/download-portal'
import { isNativeApp } from '../lib/platform'
import { fetchReleaseManifest, type ReleaseManifest } from '../lib/releases/manifest'

export function DownloadAppPage() {
  const { admin, employee } = useAuth()
  const portalHint = readDownloadPortal()
  const backHref = downloadAppBackHref(admin, employee, portalHint)
  const backLabel = downloadAppBackLabel(admin, employee, portalHint)
  const [manifest, setManifest] = useState<ReleaseManifest | null>(null)
  const [error, setError] = useState('')
  const native = isNativeApp()

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await fetchReleaseManifest('/releases/attivro-release.json', undefined, {
          trustApkOrigin: false,
        })
        if (!cancelled) setManifest(data)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load release info')
      }
    })()
    return () => { cancelled = true }
  }, [])

  const apkHref = manifest
    ? (manifest.apkUrl.startsWith('https://')
      ? manifest.apkUrl
      : `/releases/${manifest.apkFileName}`)
    : undefined
  const apkDownloadSameOrigin = Boolean(apkHref?.startsWith('/'))

  if (native) {
    return (
      <div className="login-page">
        <div className="download-app__hero download-app__hero--solo">
          <div className="download-app__mark" aria-hidden>
            <Smartphone size={28} />
          </div>
          <h1 className="download-app__title">Already in the app</h1>
          <p className="download-app__sub">
            You’re using Attivro on Android. When a new pilot build is ready, install the updated APK from your team link.
          </p>
          <Link to="/" className="btn btn--primary download-app__solo-btn">
            Go to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="download-fexo">
      <div className="download-fexo__grid" aria-hidden />

      <div className="download-fexo__shell">
        <Link to={backHref} className="download-fexo__back">
          <ArrowLeft size={18} aria-hidden />
          {backLabel}
        </Link>

        <div className="download-fexo__mark" aria-hidden>
          <CalendarCheck size={28} strokeWidth={2.2} />
        </div>

        <div className="download-fexo__hero">
          <h1 className="download-fexo__title">Attivro for Android</h1>
          <p className="download-fexo__sub">
            One app for warehouse admins and employees — attendance, salary, expenses, and requests.
          </p>
        </div>

        {error && (
          <Card>
            <div className="alert alert--warn">{error}</div>
            <p className="text-muted download-app__hint">
              Set <code>apkUrl</code> in <code>attivro-release.json</code> or run the Android release workflow.
              See <code>docs/ATTIVRO_ANDROID.md</code>.
            </p>
          </Card>
        )}

        {manifest && apkHref && (
          <Card>
            <ReleaseMeta manifest={manifest} />
            <ReleaseDetails manifest={manifest} />
            {manifest.releaseNotes && <p className="download-fexo__notes">{manifest.releaseNotes}</p>}
            <a
              className="btn btn--primary download-fexo__btn"
              href={apkHref}
              {...(apkDownloadSameOrigin ? { download: '' } : {})}
            >
              <Download size={18} aria-hidden />
              Download APK {manifest.versionName}
            </a>
            <p className="download-fexo__fine">
              Pilot build for trusted devices. Allow &quot;Install unknown apps&quot; for your browser when prompted.
            </p>
          </Card>
        )}

        <ol className="download-fexo__steps">
          <li>Download the APK using the button above.</li>
          <li>Open the file from your notification or Downloads folder.</li>
          <li>If Android asks, allow this browser to install unknown apps.</li>
          <li>Open Attivro and sign in as Admin or Employee.</li>
        </ol>
      </div>
    </div>
  )
}

function Card({ children }: { children: ReactNode }) {
  return <div className="panel glass-card download-fexo__card">{children}</div>
}

function ReleaseMeta({ manifest }: { manifest: ReleaseManifest }) {
  return (
    <div className="download-fexo__meta">
      <span className="download-fexo__badge">Android</span>
      <span className="download-fexo__build">Build {manifest.versionCode}</span>
    </div>
  )
}

function ReleaseDetails({ manifest }: { manifest: ReleaseManifest }) {
  return (
    <dl className="download-fexo__dl">
      <div>
        <dt>Version</dt>
        <dd>{manifest.versionName}</dd>
      </div>
      {manifest.releaseDate && (
        <div>
          <dt>Released</dt>
          <dd>{manifest.releaseDate}</dd>
        </div>
      )}
      <div>
        <dt>Package</dt>
        <dd><code>com.attivro.attendance</code></dd>
      </div>
    </dl>
  )
}