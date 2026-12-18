import { SplashScreen } from '@capacitor/splash-screen'
import {
  SystemBars,
  SystemBarType,
  SystemBarsStyle,
} from '@capacitor/core'
import { registerNativeOAuthBridge } from './native-oauth-bridge'
import { registerNativeBackNavigation } from './native-back'
import { isNativeApp } from './platform'

export type SystemBarAppearance = 'light' | 'dark' | 'on-dark-surface'

/** Maps app chrome to Android/iOS status & nav bar icon contrast. */
export async function syncSystemBarsStyle(appearance: SystemBarAppearance): Promise<void> {
  if (!isNativeApp()) return

  const style =
    appearance === 'light'
      ? SystemBarsStyle.Light
      : SystemBarsStyle.Dark

  try {
    await SystemBars.setStyle({ style, bar: SystemBarType.StatusBar })
    await SystemBars.setStyle({ style, bar: SystemBarType.NavigationBar })
  } catch {
    /* web / unsupported */
  }
}

/** Mark native shell + splash/back; system bar style synced from theme/layout hooks. */
export async function initNativeShell(): Promise<void> {
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('nativeShell') === '1') {
    document.documentElement.setAttribute('data-native', 'true')
    document.body.classList.add('shell-scroll-mobile')
  }

  if (!isNativeApp()) return

  document.documentElement.setAttribute('data-native', 'true')
  registerNativeOAuthBridge()

  try {
    await SplashScreen.hide()
  } catch {
    /* optional */
  }

  registerNativeBackNavigation()
}