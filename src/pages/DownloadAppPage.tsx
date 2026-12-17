import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarCheck, Download, Smartphone } from 'lucide-react'
import { isNativeApp } from '../lib/platform'

type ReleaseManifest = {
  version: string
  versionCode: number
  apkFileName: string
  apkUrl?: string
  releasedAt?: string
  notes?: string
}

const MANIFEST_URL = '/releases/attivro-release.json'

export function DownloadAppPage() {
  const [manifest, setManifest] = useState<ReleaseManifest | null>(null)
  const [error, setError] = useState('')
  const native = isNativeApp()

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(MANIFEST_URL, { cache: 'no-store' })
        if (!res.ok) throw new Error('Release info not found')
        const data = (await res.json()) as ReleaseManifest
        if (!cancelled) setManifest(data)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load release info')
      }
    })()
    return () => { cancelled = true }
  }, [])

  const apkHref = manifest
    ? (manifest.apkUrl?.trim() || `/releases/${manifest.apkFileName}`)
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
    <div className="login-page">
      <div className="login-page__glow" aria-hidden />
      <div className="login-page__grid" aria-hidden />

      <div className="download-app">
        <Link to="/" className="download-app__back">
          <ArrowLeft size={18} />
          Back to sign in
        </Link>

        <div className="download-app__mark" aria-hidden>
          <CalendarCheck size={28} strokeWidth={2.2} />
        </div>

        <div className="download-app__hero">
          <h1 className="download-app__title">Attivro for Android</h1>
          <p className="download-app__sub">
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
            {manifest.notes && <p className="download-app__notes">{manifest.notes}</p>}
            <a
              className="btn btn--primary download-app__btn"
              href={apkHref}
              {...(apkDownloadSameOrigin ? { download: '' } : {})}
            >
              <Download size={18} />
              Download APK {manifest.version}
            </a>
            <p className="download-app__fine">
              Pilot build for trusted devices. Allow &quot;Install unknown apps&quot; for your browser when prompted.
            </p>
          </Card>
        )}

        <ol className="download-app__steps">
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
  return <div className="panel download-app__card">{children}</div>
}

function ReleaseMeta({ manifest }: { manifest: ReleaseManifest }) {
  return (
    <div className="download-app__meta">
      <span className="download-app__badge">Android</span>
      <span className="text-muted">Build {manifest.versionCode}</span>
    </div>
  )
}

function ReleaseDetails({ manifest }: { manifest: ReleaseManifest }) {
  return (
    <dl className="download-app__dl">
      <div>
        <dt>Version</dt>
        <dd>{manifest.version}</dd>
      </div>
      {manifest.releasedAt && (
        <div>
          <dt>Released</dt>
          <dd>{manifest.releasedAt}</dd>
        </div>
      )}
      <div>
        <dt>Package</dt>
        <dd><code>com.attivro.attendance</code></dd>
      </div>
    </dl>
  )
}