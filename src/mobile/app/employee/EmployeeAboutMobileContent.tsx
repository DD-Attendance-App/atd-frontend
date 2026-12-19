import { useEffect, useState } from 'react'
import { fetchReleaseManifest } from '../../../lib/releases/manifest'
import { getInstalledAppVersion, isAndroidInAppUpdatesEnabled } from '../../../lib/releases/update-service'
import { isNativeApp } from '../../../lib/platform'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { formatMobileBuildInfo } from '../../lib/build-info'
import { M3Div, M3Muted } from '../../components/ui-helpers'

const WEB_VERSION = import.meta.env.VITE_APP_VERSION ?? import.meta.env.PACKAGE_VERSION ?? 'web'

export function EmployeeAboutMobileContent() {
  const [installed, setInstalled] = useState<string | null>(null)
  const [latest, setLatest] = useState<string | null>(null)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const [ver, rel] = await Promise.all([
          isAndroidInAppUpdatesEnabled() ? getInstalledAppVersion() : Promise.resolve(null),
          fetchReleaseManifest('/releases/attivro-release.json', undefined, { trustApkOrigin: false }).catch(() => null),
        ])
        if (cancelled) return
        if (ver) setInstalled(`${ver.versionName} (build ${ver.versionCode})`)
        if (rel) {
          setLatest(`${rel.versionName} (build ${rel.versionCode})`)
          if (rel.releaseNotes) setNotes(rel.releaseNotes)
        }
      } catch {
        /* ignore */
      }
    })()
    return () => { cancelled = true }
  }, [])

  const deviceLabel = isNativeApp()
    ? (installed ?? 'Loading…')
    : (WEB_VERSION ? `Web build ${WEB_VERSION}` : 'Web app')

  useMobileChrome({ title: 'About Attivro', subtitle: deviceLabel })

  return (
    <M3Div className="m3-surface-card">
      <div style={{ fontWeight: 800, marginBottom: 8 }}>Attivro</div>
      <M3Muted style={{ lineHeight: 1.5 }}>Workforce attendance & salary for your site.</M3Muted>
      <M3Muted style={{ marginTop: 12 }}>This device: {deviceLabel}</M3Muted>
      {latest && <M3Muted style={{ marginTop: 6 }}>Latest Android: {latest}</M3Muted>}
      {isNativeApp() && (
        <M3Muted style={{ marginTop: 6 }} data-testid="mobile-build-info">Build: {formatMobileBuildInfo()}</M3Muted>
      )}
      {notes && <p style={{ marginTop: 10, fontSize: 'var(--m3-caption)', lineHeight: 1.45 }}>{notes}</p>}
    </M3Div>
  )
}