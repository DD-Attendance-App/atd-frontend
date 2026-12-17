import { App as CapApp } from '@capacitor/app'
import { SplashScreen } from '@capacitor/splash-screen'
import {
  SystemBars,
  SystemBarType,
  SystemBarsStyle,
} from '@capacitor/core'
import { registerNativeOAuthBridge } from './native-oauth-bridge'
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
  if (!isNativeApp()) return

  document.documentElement.setAttribute('data-native', 'true')
  registerNativeOAuthBridge()

  try {
    await SplashScreen.hide()
  } catch {
    /* optional */
  }

  void CapApp.addListener('backButton', () => {
    if (window.history.length > 1) {
      window.history.back()
    } else {
      void CapApp.exitApp()
    }
  })
}