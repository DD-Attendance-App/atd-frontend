import { useEffect, type ReactNode } from 'react'
import { useTheme } from '../../lib/theme'
import '../styles/m3-tokens.css'

type Props = { children: ReactNode }

/** Wraps native mobile routes in approved V3 scoped design system. */
export function NativeMobileAppProvider({ children }: Props) {
  const { resolved, density, textScale } = useTheme()

  useEffect(() => {
    document.documentElement.setAttribute('data-mobile-v3', 'true')
    return () => document.documentElement.removeAttribute('data-mobile-v3')
  }, [])

  return (
    <div
      className="attivro-mobile-app"
      data-m3-theme={resolved}
      data-m3-density={density}
      data-m3-text={textScale}
      style={{ height: '100%', minHeight: 0 }}
    >
      {children}
    </div>
  )
}