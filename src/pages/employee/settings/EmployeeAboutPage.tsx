import { ArrowLeft, CalendarCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { fetchReleaseManifest, type ReleaseManifest } from '../../../lib/releases/manifest'
import { getInstalledAppVersion, isAndroidInAppUpdatesEnabled } from '../../../lib/releases/update-service'
import { isNativeApp } from '../../../lib/platform'

import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { EmployeeAboutMobileContent } from '../../../mobile/app/employee/EmployeeAboutMobileContent'

export function EmployeeAboutPage() {
  return <NativePageSwitch mobile={EmployeeAboutMobileContent} desktop={EmployeeAboutPageDesktop} />
}

function EmployeeAboutPageDesktop() {
  const [installed, setInstalled] = useState<{ versionName: string; versionCode: number } | null>(null)
  const [manifest, setManifest] = useState<ReleaseManifest | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const [ver, rel] = await Promise.all([
          isAndroidInAppUpdatesEnabled() ? getInstalledAppVersion() : Promise.resolve(null),
          fetchReleaseManifest('/releases/attivro-release.json', undefined, { trustApkOrigin: false }).catch(() => null),
        ])
        if (!cancelled) {
          if (ver) setInstalled({ versionName: ver.versionName, versionCode: ver.versionCode })
          if (rel) setManifest(rel)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load release info')
      }
    })()
    return () => { cancelled = true }
  }, [])

  const webVersion = import.meta.env.VITE_APP_VERSION ?? import.meta.env.PACKAGE_VERSION

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="About Attivro"
          subtitle="Version information and Android download"
          actions={
            <Link to="/employee/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>

      <div className="panel glass-card about-attivro">
        <div className="about-attivro__brand">
          <div className="about-attivro__logo" aria-hidden><CalendarCheck size={24} /></div>
          <div>
            <h2 className="about-attivro__name">Attivro</h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.8125rem' }}>Workforce attendance & salary</p>
          </div>
        </div>
        <dl className="about-attivro__meta">
          <div>
            <dt>This device</dt>
            <dd>
              {isNativeApp()
                ? (installed
                  ? `${installed.versionName} (build ${installed.versionCode})`
                  : 'Loading…')
                : (webVersion ? `Web build ${webVersion}` : 'Web app (browser)')}
            </dd>
          </div>
          {manifest && (
            <>
              <div>
                <dt>Latest Android release</dt>
                <dd>{manifest.versionName} (build {manifest.versionCode})</dd>
              </div>
              {manifest.releaseNotes && (
                <p className="about-attivro__notes">{manifest.releaseNotes}</p>
              )}
            </>
          )}
        </dl>
        {error && <p className="text-muted" style={{ fontSize: '0.8125rem' }}>{error}</p>}
        {!isNativeApp() && (
          <Link to="/download" className="btn btn--primary" style={{ marginTop: 12 }}>
            Get the Android app
          </Link>
        )}
        <p className="text-muted" style={{ fontSize: '0.75rem', marginTop: 14, lineHeight: 1.5 }}>
          In-app updates apply to the signed Android build only. Browser sessions cannot install APK updates from this page.
        </p>
      </div>
    </PageStack>
  )
}