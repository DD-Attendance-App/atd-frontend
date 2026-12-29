import { useEffect, type ReactNode } from 'react'
import { useTheme } from '../../lib/theme'
import { isNativeApp } from '../../lib/platform'
import '../styles/m3-tokens.css'
import '../styles/android-design.css'

type Props = { children: ReactNode; androidAdmin?: boolean }

/** Wraps native mobile routes in approved V3 scoped design system. */
export function NativeMobileAppProvider({ children, androidAdmin }: Props) {
  const { resolved, density, textScale } = useTheme()

  useEffect(() => {
    document.documentElement.setAttribute('data-mobile-v3', 'true')
    return () => {
      // Capacitor: keep the attribute across auth → onboarding → app remounts
      // so 100dvh/max-height is not re-applied against a shrunk IME viewport.
      if (!isNativeApp()) document.documentElement.removeAttribute('data-mobile-v3')
    }
  }, [])

  return (
    <div
      className="attivro-mobile-app"
      data-android-admin={androidAdmin || undefined}
      data-m3-theme={resolved}
      data-m3-density={density}
      data-m3-text={textScale}
      style={{ height: '100%', minHeight: 0 }}
    >
      {children}
    </div>
  )
}
