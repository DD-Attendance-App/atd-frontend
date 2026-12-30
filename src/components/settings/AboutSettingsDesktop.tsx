import { CalendarCheck, ChevronRight, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppUpdateSettingsPanel } from '../updates/AppUpdateSettingsPanel'
import { rememberDownloadPortal, type DownloadPortal } from '../../lib/download-portal'
import { isNativeApp } from '../../lib/platform'

export function AboutSettingsDesktop({ downloadPortal = 'company' }: { downloadPortal?: DownloadPortal }) {
  const native = isNativeApp()

  return (
    <div className="pref-about stagger">
      <div className="pref-brand panel glass-card">
        <div className="pref-brand__glow" aria-hidden />
        <div className="pref-brand__logo" aria-hidden>
          <CalendarCheck size={26} strokeWidth={2.2} />
        </div>
        <div className="pref-brand__copy">
          <p className="pref-brand__eyebrow">Attivro</p>
          <h2 className="pref-brand__title">Workforce attendance &amp; salary</h2>
          <p className="pref-brand__meta">Web admin &amp; employee portals · Android field app</p>
        </div>
      </div>

      <div className="pref-about__grid">
        <AppUpdateSettingsPanel />

        {!native && (
          <Link
            to="/download"
            className="pref-android-link panel glass-card"
            onClick={() => rememberDownloadPortal(downloadPortal)}
          >
            <span className="pref-android-link__icon" aria-hidden>
              <Smartphone size={20} />
            </span>
            <span className="pref-android-link__text">
              <span className="pref-android-link__title">Get the Android app</span>
              <span className="pref-android-link__desc">Download APK, version info, and install steps</span>
            </span>
            <ChevronRight size={18} className="pref-android-link__chev" aria-hidden />
          </Link>
        )}
      </div>

      <p className="pref-foot text-muted">
        © {new Date().getFullYear()} Attivro. All rights reserved.
      </p>
    </div>
  )
}