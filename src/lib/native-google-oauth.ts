import { App } from '@capacitor/app'
import type { PluginListenerHandle } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { isNativeApp } from './platform'
import { oauthCallbackPathFromDeepLink } from './oauth-params'

type OAuthUrlResult = { url: string }

/**
 * In-app browser OAuth for Android/iOS (system WebView assign breaks PKCE return).
 */
export async function openNativeGoogleOAuth(getOAuthUrl: () => Promise<OAuthUrlResult>): Promise<void> {
  const { url } = await getOAuthUrl()
  if (!url) throw new Error('Google sign-in did not return a URL')

  return new Promise((resolve, reject) => {
    let settled = false
    let listenerHandle: PluginListenerHandle | undefined

    const finish = (fn: () => void) => {
      if (settled) return
      settled = true
      void listenerHandle?.remove()
      fn()
    }

    const timeout = window.setTimeout(() => {
      finish(() => reject(new Error('Google sign-in timed out. Try again.')))
    }, 120_000)

    void App.addListener('appUrlOpen', async ({ url: deepLink }) => {
      if (!deepLink.includes('auth/callback') && !deepLink.includes('code=')) return
      window.clearTimeout(timeout)
      try {
        await Browser.close()
      } catch {
        /* already closed */
      }
      oauthCallbackPathFromDeepLink(deepLink)
      const parsed = new URL(deepLink)
      if (parsed.hash) {
        window.location.hash = parsed.hash
      } else {
        window.location.hash = `#/auth/callback${parsed.search}`
      }
      finish(() => resolve())
    }).then(h => {
      listenerHandle = h
    })

    void Browser.open({ url, presentationStyle: 'fullscreen' }).catch(err => {
      window.clearTimeout(timeout)
      finish(() => reject(err instanceof Error ? err : new Error('Could not open browser')))
    })
  })
}

export function shouldUseNativeGoogleOAuth(): boolean {
  return isNativeApp()
}