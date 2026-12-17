import { Browser } from '@capacitor/browser'
import { beginNativeOAuthWait, cancelNativeOAuthWait } from './native-oauth-bridge'

type OAuthUrlResult = { url: string }

/** Opens Google OAuth in system browser tab; returns when deep link fires. */
export async function openNativeGoogleOAuth(getOAuthUrl: () => Promise<OAuthUrlResult>): Promise<void> {
  const waitDone = beginNativeOAuthWait()
  let url: string | undefined
  try {
    const result = await getOAuthUrl()
    url = result.url
  } catch (e) {
    cancelNativeOAuthWait(e instanceof Error ? e.message : 'Google sign-in failed')
    throw e
  }
  if (!url) {
    cancelNativeOAuthWait('Google sign-in did not return a URL')
    throw new Error('Google sign-in did not return a URL')
  }
  await Browser.open({ url, presentationStyle: 'fullscreen' })
  await waitDone
}