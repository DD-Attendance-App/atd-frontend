import type { ReactNode } from 'react'
import { CalendarCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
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
  /** DEV-only notice (e.g. native shell preview on desktop). */
  devPreviewBanner?: string
  /**
   * Nested inside V3 MobileAuthShell — skip full-viewport + safe-area padding
   * so insets are applied exactly once by `.m3-body--auth`.
   */
  embedded?: boolean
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
  devPreviewBanner,
  embedded = false,
}: Props) {
  const { theme, setTheme } = useTheme()
  const native = isNativeApp()

  useModalNativeBack(Boolean(onBack), () => onBack?.())

  return (
    <div className={`auth-screen${native && !embedded ? ' auth-screen--native' : ''}${embedded ? ' auth-screen--embedded' : ''}`}>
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
        {devPreviewBanner && (
          <p className="auth-screen__dev-banner" role="status">
            {devPreviewBanner}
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