import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import '../styles/m3-tokens.css'
import { resolvePrototypeScreenV3 } from '../screens/prototypes/v3/registry'

/** Isolated phone preview — no app shell bleed; V3 registry. */
export function MobilePreviewStandalone() {
  const [params] = useSearchParams()
  const screen = params.get('screen')
  const theme = params.get('theme') === 'light' ? 'light' : 'dark'
  const capture = params.get('capture') === '1'
  const width = Math.min(430, Math.max(320, Number(params.get('width')) || 393))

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

  const Screen = useMemo(() => resolvePrototypeScreenV3(screen), [screen])

  return (
    <div
      className="mobile-preview-root"
      style={
        capture
          ? { width, height: 852, margin: '0 auto' }
          : undefined
      }
    >
      <div className="attivro-mobile-app" data-m3-theme={theme} data-m3-density="comfortable">
        <Screen />
      </div>
    </div>
  )
}