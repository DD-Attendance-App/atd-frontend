import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { isNativeApp } from './platform'
import { oauthParamsFromLocation } from './oauth-params'

/** Must match Supabase → Redirect URLs and AndroidManifest intent-filter. */
export const NATIVE_OAUTH_REDIRECT = 'com.attivro.attendance://auth/callback'

type Waiter = {
  resolve: () => void
  reject: (e: Error) => void
  timer: ReturnType<typeof setTimeout>
}

let waiter: Waiter | null = null
let registered = false

export function routeToOAuthCallback(deepLink: string): void {
  const params = oauthParamsFromLocation(deepLink)
  const qs = params.toString()
  const base = `${window.location.origin}/`
  window.location.href = `${base}#/auth/callback${qs ? `?${qs}` : ''}`
}

export function deliverOAuthReturnUrl(url: string): boolean {
  const hit =
    url.includes('auth/callback')
    || url.includes('code=')
    || url.includes('error=')
    || url.startsWith('com.attivro.attendance://')
  if (!hit) return false

  routeToOAuthCallback(url)
  void Browser.close().catch(() => undefined)

  if (waiter) {
    clearTimeout(waiter.timer)
    waiter.resolve()
    waiter = null
  }
  return true
}

export function beginNativeOAuthWait(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (waiter) {
      reject(new Error('Sign-in already in progress'))
      return
    }
    const timer = setTimeout(() => {
      waiter = null
      reject(new Error('Google sign-in timed out. Try again.'))
    }, 120_000)
    waiter = { resolve, reject, timer }
  })
}

export function cancelNativeOAuthWait(message: string): void {
  if (waiter) {
    clearTimeout(waiter.timer)
    waiter.reject(new Error(message))
    waiter = null
  }
}

/** Call once on native app start — routes OAuth returns into the WebView. */
export function registerNativeOAuthBridge(): void {
  if (!isNativeApp() || registered) return
  registered = true

  void App.addListener('appUrlOpen', ({ url }) => {
    deliverOAuthReturnUrl(url)
  })

  void App.getLaunchUrl().then(launch => {
    if (launch?.url) deliverOAuthReturnUrl(launch.url)
  }).catch(() => undefined)

  void Browser.addListener('browserFinished', () => {
    if (waiter) {
      cancelNativeOAuthWait('Google sign-in was cancelled.')
    }
  }).catch(() => undefined)
}