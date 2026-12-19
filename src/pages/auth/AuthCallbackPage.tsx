import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { oauthParamsFromLocation } from '../../lib/oauth-params'
import { humanizeApiError } from '../../lib/humanize-api-error'
import { supabase } from '../../lib/supabase'
import { NativeAuthV3Shell } from '../../mobile/integration/NativeAuthV3Shell'
import { isNativeMobileV3 } from '../../mobile/integration/useNativeMobileV3'
import { MobileBootBlock } from '../../mobile/app/shared/mobile-states'

/**
 * OAuth return URL. PKCE: Supabase client (detectSessionInUrl) + one-shot code exchange if needed.
 * Loading UI: single branded boot — never nest AuthScreenShell brand + WorkspacePreparing.
 */
export function AuthCallbackPage() {
  const { bootstrapAdminSession } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [status, setStatus] = useState('Completing Google authentication…')

  useEffect(() => {
    const client = supabase
    if (!client) {
      setError('Auth is not configured (missing VITE_SUPABASE_URL / ANON_KEY in this build).')
      return
    }

    let cancelled = false
    const url = new URL(window.location.href)
    const params = oauthParamsFromLocation()
    const oauthErr = params.get('error_description') ?? params.get('error')
    if (oauthErr) {
      setError(decodeURIComponent(oauthErr.replace(/\+/g, ' ')))
      return
    }

    const isRecovery =
      params.get('type') === 'recovery'
      || window.location.hash.includes('type=recovery')

    const code = params.get('code')

    let finished = false
    let completing = false
    const goNext = () => {
      if (cancelled || finished) return
      finished = true
      const base = `${url.origin}${url.pathname || '/'}`
      window.history.replaceState({}, '', `${base}#/auth/callback`)
      navigate(isRecovery ? '/auth/reset-password' : '/admin/onboarding', { replace: true })
    }

    const complete = async (accessToken: string) => {
      if (finished || completing) return
      completing = true
      if (!cancelled) setStatus('Preparing your workspace…')
      try {
        await bootstrapAdminSession(accessToken)
        goNext()
      } catch (e) {
        if (!cancelled) {
          const raw = e instanceof Error ? e.message : 'Could not complete sign-in'
          setError(humanizeApiError(raw))
        }
      } finally {
        completing = false
      }
    }

    let codeExchanged = false
    const resolveSession = async (): Promise<string | null> => {
      const { data, error: sessErr } = await client.auth.getSession()
      if (sessErr) throw sessErr
      if (data.session?.access_token) return data.session.access_token

      if (code && !codeExchanged) {
        codeExchanged = true
        if (!cancelled) setStatus('Confirming your Google account…')
        const exchanged = await client.auth.exchangeCodeForSession(code)
        if (exchanged.error && !/already used|verifier/i.test(exchanged.error.message)) {
          throw exchanged.error
        }
        const token = exchanged.data.session?.access_token
        if (token) return token
        const again = await client.auth.getSession()
        return again.data.session?.access_token ?? null
      }
      return null
    }

    ;(async () => {
      try {
        for (let i = 0; i < 25; i++) {
          if (cancelled || finished) return
          const token = await resolveSession()
          if (token) {
            await complete(token)
            return
          }
          await new Promise(r => setTimeout(r, 180))
        }
        if (!cancelled && !finished) {
          setError(
            'Sign-in timed out. Add https://ddatd-app.vercel.app/auth/callback to Supabase redirect URLs and redeploy with VITE_API_URL set.',
          )
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not complete sign-in')
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [bootstrapAdminSession, navigate])

  if (error) {
    return (
      <NativeAuthV3Shell>
        <AuthScreenShell title="Sign-in problem" subtitle="We could not finish connecting your account." backHref="/" backLabel="Back to sign in" embedded={isNativeMobileV3()}>
          <div className="alert alert--danger">{error}</div>
          <button type="button" className="auth-btn auth-btn--primary" onClick={() => navigate('/', { replace: true })}>
            Try again
          </button>
        </AuthScreenShell>
      </NativeAuthV3Shell>
    )
  }

  return (
    <NativeAuthV3Shell>
      <div className="auth-callback-boot" data-testid="auth-callback-loading">
        <MobileBootBlock state="connecting" title="Signing you in" sub={status} />
      </div>
    </NativeAuthV3Shell>
  )
}
