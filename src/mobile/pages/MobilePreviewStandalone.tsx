import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import '../styles/m3-tokens.css'
import { resolvePrototypeScreen } from '../screens/prototypes/v2/registry'

/** Isolated 393×852 preview — no app shell, no fixed nav bleed. */
export function MobilePreviewStandalone() {
  const [params] = useSearchParams()
  const screen = params.get('screen')
  const theme = params.get('theme') === 'light' ? 'light' : 'dark'
  const capture = params.get('capture') === '1'

  useEffect(() => {
    document.documentElement.classList.add('mobile-preview-standalone')
    document.documentElement.style.setProperty('--preview-bg', theme === 'light' ? '#e8ecf0' : '#05080c')
    document.body.classList.remove('shell-scroll-mobile')
    document.body.style.overflow = 'hidden'
    return () => {
      document.documentElement.classList.remove('mobile-preview-standalone')
      document.body.style.overflow = ''
    }
  }, [theme])

  const Screen = useMemo(() => resolvePrototypeScreen(screen), [screen])

  return (
    <div
      className="mobile-preview-root"
      style={
        capture
          ? { width: 393, height: 852, margin: '0 auto' }
          : undefined
      }
    >
      <div className="attivro-mobile-app" data-m3-theme={theme}>
        <Screen />
      </div>
    </div>
  )
}