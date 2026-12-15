import { Capacitor } from '@capacitor/core'

/** True when running inside the Capacitor Android/iOS shell (not the mobile browser). */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform()
}

export function nativePlatform(): 'android' | 'ios' | 'web' {
  return Capacitor.getPlatform() as 'android' | 'ios' | 'web'
}