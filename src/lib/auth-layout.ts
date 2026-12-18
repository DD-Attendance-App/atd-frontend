import { useEffect, useState } from 'react'
import { isNativeApp } from './platform'

const DEV_NATIVE_AUTH_KEY = 'atd-dev-native-auth-preview'

/** DEV only: `?nativeAuth=1` enables native auth shell on desktop until `?nativeAuth=0`. */
export function initDevNativeAuthFromUrl(): void {
  if (!import.meta.env.DEV) return
  try {
    const q = new URLSearchParams(window.location.search)
    if (q.get('nativeAuth') === '1') sessionStorage.setItem(DEV_NATIVE_AUTH_KEY, '1')
    if (q.get('nativeAuth') === '0') sessionStorage.removeItem(DEV_NATIVE_AUTH_KEY)
  } catch {
    /* ignore */
  }
}

export function isDevNativeAuthPreview(): boolean {
  if (!import.meta.env.DEV) return false
  try {
    return sessionStorage.getItem(DEV_NATIVE_AUTH_KEY) === '1'
  } catch {
    return false
  }
}

/** Native shell, narrow mobile browser, or dev preview of native login. */
export function getCompactAuthLayout(): boolean {
  if (isNativeApp()) return true
  if (typeof window === 'undefined') return false
  if (isDevNativeAuthPreview()) return true
  return window.matchMedia('(max-width: 640px)').matches
}

export function useCompactAuthLayout(): boolean {
  const [compact, setCompact] = useState(getCompactAuthLayout)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const sync = () => setCompact(getCompactAuthLayout())
    mq.addEventListener('change', sync)
    window.addEventListener('storage', sync)
    window.addEventListener('atd-auth-layout', sync)
    return () => {
      mq.removeEventListener('change', sync)
      window.removeEventListener('storage', sync)
      window.removeEventListener('atd-auth-layout', sync)
    }
  }, [])

  return compact
}