import { focusManager } from '@tanstack/react-query'
import { App } from '@capacitor/app'
import { SplashScreen } from '@capacitor/splash-screen'
import {
  SystemBars,
  SystemBarType,
  SystemBarsStyle,
} from '@capacitor/core'
import { applyAndroidViewportMeta, createAndroidShellHeightLock } from './android-viewport'
import { registerNativeOAuthBridge } from './native-oauth-bridge'
import { registerNativeBackNavigation } from './native-back'
import { isNativeApp, nativePlatform } from './platform'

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
  if (new URLSearchParams(window.location.search).get('nativeShell') === '1' && !isNativeApp()) {
    document.documentElement.setAttribute('data-native', 'true')
    document.body.classList.add('shell-scroll-mobile')
  }

  if (!isNativeApp()) return

  document.documentElement.setAttribute('data-native', 'true')
  document.documentElement.setAttribute('data-mobile-v3', 'true')
  if (nativePlatform() === 'android') {
    document.documentElement.setAttribute('data-native-android', 'true')
    applyAndroidViewportMeta()
    const lock = createAndroidShellHeightLock()
    void App.addListener('resume', () => {
      lock.apply()
    })
    void App.addListener('appStateChange', ({ isActive }) => {
      focusManager.setFocused(isActive)
      if (isActive) lock.apply()
    })
  }
  registerNativeOAuthBridge()

  try {
    await SplashScreen.hide()
  } catch {
    /* optional */
  }

  registerNativeBackNavigation()
}
