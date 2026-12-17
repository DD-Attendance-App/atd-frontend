import { isNativeApp } from './platform'
import { NATIVE_OAUTH_REDIRECT } from './native-oauth-bridge'

/** Where Supabase OAuth / email links should return (web + Capacitor). */
export function getAuthRedirectUrl(path = '/auth/callback'): string {
  if (typeof window === 'undefined') return ''
  if (isNativeApp()) {
    return NATIVE_OAUTH_REDIRECT
  }
  const origin = window.location.origin
  if (window.location.hash.startsWith('#/')) {
    return `${origin}/#${path}`
  }
  return `${origin}${path}`
}

/** Feature flags — set in Vercel / .env so broken providers stay hidden until configured. */
export const authFeatures = {
  google: (import.meta.env.VITE_AUTH_GOOGLE ?? '1') !== '0',
  phone: (import.meta.env.VITE_AUTH_PHONE ?? '0') === '1',
  /** Production go-live only (backend PUBLIC_REGISTRATION). */
  publicRegistration: (import.meta.env.VITE_PUBLIC_REGISTRATION ?? '0') === '1',
  /** Local testing: pair with backend DEV_REGISTRATION=true (never in production). */
  devRegistration:
    import.meta.env.DEV && (import.meta.env.VITE_DEV_REGISTRATION ?? '1') === '1',
  /** Mobile/web builds: show sign-up unless explicitly hidden (VITE_APP_SIGNUP=0). */
  appSignup: (import.meta.env.VITE_APP_SIGNUP ?? '1') === '1',
}

export function registrationEnabled(): boolean {
  return authFeatures.publicRegistration || authFeatures.devRegistration || authFeatures.appSignup
}

/** E.164 for India (+91 ten-digit mobile). */
export function normalizeIndiaPhone(input: string): string {
  const trimmed = input.trim()
  if (trimmed.startsWith('+')) {
    const digits = trimmed.slice(1).replace(/\D/g, '')
    return `+${digits}`
  }
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length === 10) return `+91${digits}`
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`
  return `+${digits}`
}