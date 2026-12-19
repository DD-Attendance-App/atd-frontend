import { useEffect, useState } from 'react'
import { CalendarCheck, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  checkForAppUpdate,
  getInstalledAppVersion,
  getUpdateCheckSnapshot,
  isAndroidInAppUpdatesEnabled,
  subscribeUpdateChecks,
  subscribeUpdateSnapshot,
  type UpdateCheckResult,
} from '../../../lib/releases/update-service'
import { EXPECTED_PACKAGE_NAME } from '../../../lib/releases/manifest'
import { isNativeApp } from '../../../lib/platform'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { formatMobileBuildInfo, MOBILE_BUILD_INFO } from '../../lib/build-info'
import { M3Div, M3Muted } from '../../components/ui-helpers'

const WEB_VERSION = import.meta.env.VITE_APP_VERSION ?? import.meta.env.PACKAGE_VERSION ?? 'web'
const IS_DEV_CHANNEL = import.meta.env.DEV || MOBILE_BUILD_INFO.mode === 'mobile' || MOBILE_BUILD_INFO.mode === 'development'

type Props = {
  settingsBackTo: string
}

export function AboutAndUpdatesMobileContent({ settingsBackTo }: Props) {
  const [versionName, setVersionName] = useState('…')
  const [versionCode, setVersionCode] = useState<number | null>(null)
  const [packageName, setPackageName] = useState<string | null>(null)
  const [statusLabel, setStatusLabel] = useState(getUpdateCheckSnapshot().statusLabel)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const androidUpdates = isAndroidInAppUpdatesEnabled()
  const native = isNativeApp()

  useMobileChrome({ title: 'About & updates', subtitle: 'Version, channel, and updates' })

  useEffect(() => {
    if (!androidUpdates) {
      setVersionName(WEB_VERSION ? `Web ${WEB_VERSION}` : 'Web app')
      return
    }
    void getInstalledAppVersion().then(v => {
      setVersionName(v.versionName)
      setVersionCode(v.versionCode)
      setPackageName(v.packageName ?? null)
    }).catch(() => {
      setVersionName('Unavailable')
    })
  }, [androidUpdates])

  useEffect(() => {
    if (!androidUpdates) return
    const unsubSnap = subscribeUpdateSnapshot(snap => setStatusLabel(snap.statusLabel))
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
  }, [androidUpdates])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4500)
    return () => clearTimeout(t)
  }, [toast])

  const isDebugPackage = Boolean(packageName && packageName !== EXPECTED_PACKAGE_NAME)
  const updatesDisabled = !androidUpdates || isDebugPackage

  async function checkNow() {
    if (updatesDisabled) {
      setToast(
        isDebugPackage
          ? 'DEV builds do not install production APK updates.'
          : 'Update checking is not available in this session.',
      )
      return
    }
    setBusy(true)
    try {
      await checkForAppUpdate({ manual: true })
    } finally {
      setTimeout(() => setBusy(false), 600)
    }
  }

  const channelLabel = isDebugPackage
    ? 'DEV (debug package)'
    : native
      ? 'Android'
      : 'Web'

  return (
    <>
      <Link to={settingsBackTo} className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 12, minHeight: 36 }}>
        ‹ Settings
      </Link>

      <M3Div className="m3-surface-card" style={{ textAlign: 'center', marginBottom: 12 }}>
        <div className="m3-boot__logo" style={{ margin: '0 auto 12px' }} aria-hidden>
          <CalendarCheck size={26} />
        </div>
        <div style={{ fontWeight: 900, fontSize: '1.15rem' }}>Attivro</div>
        <M3Muted style={{ marginTop: 4 }}>Workforce attendance & salary</M3Muted>
      </M3Div>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <dl style={{ margin: 0, display: 'grid', gap: 10 }}>
          <div>
            <M3Muted>Installed version</M3Muted>
            <div style={{ fontWeight: 700 }}>{versionName}</div>
          </div>
          {versionCode != null && (
            <div>
              <M3Muted>Build number</M3Muted>
              <div style={{ fontWeight: 700 }}>{versionCode}</div>
            </div>
          )}
          <div>
            <M3Muted>Channel</M3Muted>
            <div style={{ fontWeight: 700 }}>{channelLabel}</div>
          </div>
          {androidUpdates && (
            <div>
              <M3Muted>Update status</M3Muted>
              <div style={{ fontWeight: 700 }}>
                {updatesDisabled
                  ? 'Production updates disabled for this build'
                  : statusLabel}
              </div>
            </div>
          )}
        </dl>

        <button
          type="button"
          className="m3-btn m3-btn--tonal"
          style={{ marginTop: 14 }}
          disabled={busy}
          onClick={() => void checkNow()}
        >
          <RefreshCw size={16} /> Check for updates
        </button>
        {toast && (
          <p role="status" style={{ marginTop: 10, fontSize: 'var(--m3-caption)', color: 'var(--m3-text-muted)' }}>
            {toast}
          </p>
        )}
        {updatesDisabled && (
          <M3Muted style={{ marginTop: 10, lineHeight: 1.45 }}>
            {isDebugPackage
              ? 'This Attivro DEV APK cannot offer or install production updates. Use your team DEV link for pilot builds.'
              : 'In-app updates are available in the signed Android app.'}
          </M3Muted>
        )}
      </M3Div>

      {(IS_DEV_CHANNEL || import.meta.env.DEV) && native && (
        <p className="m3-field-hint" data-testid="mobile-build-info">
          Build: {formatMobileBuildInfo()}
          {packageName ? ` · ${packageName}` : ''}
        </p>
      )}

      <M3Muted style={{ marginTop: 16, lineHeight: 1.5, fontSize: '0.75rem' }}>
        © {new Date().getFullYear()} Attivro. All rights reserved.
      </M3Muted>
      {!native && (
        <Link to="/download" className="m3-btn m3-btn--ghost" style={{ marginTop: 12, textDecoration: 'none' }}>
          Android download page
        </Link>
      )}
    </>
  )
}
