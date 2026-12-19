import { isNativeApp } from '../../lib/platform'

/** True in Capacitor Android/iOS — use dedicated `src/mobile/` UI (not desktop DOM + CSS). */
export function useNativeMobileV3(): boolean {
  return isNativeApp()
}

export function isNativeMobileV3(): boolean {
  return isNativeApp()
}