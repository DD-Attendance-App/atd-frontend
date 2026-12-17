import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { WorkspacePreparing } from '../../components/WorkspacePreparing'
import { oauthParamsFromLocation } from '../../lib/oauth-params'
import { supabase } from '../../lib/supabase'

/**
 * OAuth return URL. PKCE: Supabase client (detectSessionInUrl) + one-shot code exchange if needed.
 */
export function AuthCallbackPage() {
  const { bootstrapAdminSession } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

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
      try {
        await bootstrapAdminSession(accessToken)
        goNext()
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not complete sign-in')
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

    const { data: sub } = client.auth.onAuthStateChange((event, session) => {
      if (cancelled || finished || completing || !session?.access_token) return
      if (event === 'SIGNED_IN') {
        void complete(session.access_token)
      }
    })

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
      sub.subscription.unsubscribe()
    }
  }, [bootstrapAdminSession, navigate])

  if (error) {
    return (
      <div className="onboard-overlay onboard-overlay--boot">
        <div className="onboard-overlay__backdrop" aria-hidden />
        <div className="onboard-overlay__center">
          <div className="workspace-boot glass-card" style={{ maxWidth: 400 }}>
            <div className="alert alert--danger" style={{ marginBottom: 14, textAlign: 'left' }}>{error}</div>
            <button type="button" className="btn btn--primary" style={{ width: '100%' }} onClick={() => navigate('/', { replace: true })}>
              Back to sign in
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <WorkspacePreparing label="Signing you in…" />
}