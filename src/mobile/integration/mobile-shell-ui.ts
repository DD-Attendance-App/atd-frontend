import { useEffect, useState } from 'react'
import { isNativeApp } from '../../lib/platform'

/** Max width for phone-style shell (matches web-responsive / shell-scroll-mobile). */
export const MOBILE_SHELL_MAX_WIDTH_PX = 767

/** Capacitor app, or mobile browser at phone width — use `src/mobile/` shell + page content. */
export function getMobileShellUi(): boolean {
  if (isNativeApp()) return true
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(`(max-width: ${MOBILE_SHELL_MAX_WIDTH_PX}px)`).matches
}

export function useMobileShellUi(): boolean {
  const [mobile, setMobile] = useState(getMobileShellUi)
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_SHELL_MAX_WIDTH_PX}px)`)
    const sync = () => setMobile(getMobileShellUi())
    sync()
    mq.addEventListener('change', sync)
    window.addEventListener('orientationchange', sync)
    return () => {
      mq.removeEventListener('change', sync)
      window.removeEventListener('orientationchange', sync)
    }
  }, [])
  return mobile
}