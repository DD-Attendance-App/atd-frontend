import type { ReactNode } from 'react'
import { CalendarCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { isDevNativeAuthPreview } from '../../lib/auth-layout'
import { isNativeApp } from '../../lib/platform'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'

type Props = {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  /** Compact brand block above title (mobile reference layout). */
  showBrand?: boolean
  backHref?: string
  backLabel?: string
  onBack?: () => void
}

export function AuthScreenShell({
  title,
  subtitle,
  children,
  footer,
  showBrand = true,
  backHref,
  backLabel = 'Back',
  onBack,
}: Props) {
  const { theme, setTheme } = useTheme()
  const native = isNativeApp()
  const devNativePreview = isDevNativeAuthPreview()

  useModalNativeBack(Boolean(onBack), () => onBack?.())

  return (
    <div className={`auth-screen${native ? ' auth-screen--native' : ''}`}>
      {!native && (
        <div className="auth-screen__theme" role="group" aria-label="Color theme">
          {(['light', 'dark', 'system'] as const).map(t => (
            <button
              key={t}
              type="button"
              className={theme === t ? 'is-on' : ''}
              onClick={() => setTheme(t)}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <div className="auth-screen__inner">
        {devNativePreview && (
          <p className="auth-screen__dev-banner" role="status">
            Dev preview: native auth shell (session). Clear with <code>?nativeAuth=0</code> on login URL.
          </p>
        )}
        {showBrand && (
          <header className="auth-screen__brand">
            <div className="auth-screen__logo" aria-hidden>
              <CalendarCheck size={22} />
            </div>
            <p className="auth-screen__app-name">Attivro</p>
            {native && <p className="auth-screen__tagline">Smart workforce management</p>}
          </header>
        )}

        {(backHref || onBack) && (
          <div className="auth-screen__back">
            {backHref ? (
              <Link to={backHref}>{backLabel}</Link>
            ) : (
              <button type="button" className="auth-screen__back-btn" onClick={onBack}>
                {backLabel}
              </button>
            )}
          </div>
        )}

        <div className="auth-screen__head">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>

        <div className="auth-screen__body">{children}</div>
        {footer && <footer className="auth-screen__foot">{footer}</footer>}
      </div>
    </div>
  )
}