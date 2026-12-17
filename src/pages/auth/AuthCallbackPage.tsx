import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { WorkspacePreparing } from '../../components/WorkspacePreparing'
import { supabase } from '../../lib/supabase'

/**
 * OAuth return URL. PKCE is handled by Supabase (detectSessionInUrl).
 * Bootstrap admin profile before entering /admin to avoid auth boot flashes.
 */
export function AuthCallbackPage() {
  const { bootstrapAdminSession } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) {
      setError('Auth is not configured')
      return
    }

    let cancelled = false
    const url = new URL(window.location.href)
    const oauthErr = url.searchParams.get('error_description') ?? url.searchParams.get('error')
    if (oauthErr) {
      setError(decodeURIComponent(oauthErr.replace(/\+/g, ' ')))
      return
    }

    const isRecovery =
      url.searchParams.get('type') === 'recovery'
      || window.location.hash.includes('type=recovery')

    let finished = false
    let completing = false
    const goNext = () => {
      if (cancelled || finished) return
      finished = true
      window.history.replaceState({}, '', url.pathname || '/auth/callback')
      navigate(isRecovery ? '/auth/reset-password' : '/admin/onboarding', { replace: true })
    }

    const complete = async (accessToken: string) => {
      if (finished || completing) return
      completing = true
      try {
        await bootstrapAdminSession(accessToken)
        goNext()
      } finally {
        completing = false
      }
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled || finished || !session?.access_token) return
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        void complete(session.access_token).catch((e: unknown) => {
          if (!cancelled) {
            setError(e instanceof Error ? e.message : 'Could not complete sign-in')
          }
        })
      }
    })

    ;(async () => {
      await new Promise(r => setTimeout(r, 50))
      for (let i = 0; i < 40; i++) {
        if (cancelled || finished) return
        const { data, error: sessErr } = await supabase.auth.getSession()
        if (sessErr) {
          if (!cancelled) setError(sessErr.message)
          return
        }
        if (data.session?.access_token) {
          try {
            await complete(data.session.access_token)
          } catch (e) {
            if (!cancelled) setError(e instanceof Error ? e.message : 'Could not complete sign-in')
          }
          return
        }
        await new Promise(r => setTimeout(r, 150))
      }
      if (!cancelled && !finished) {
        setError('Google sign-in did not complete. Please try again.')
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
          <div className="workspace-boot glass-card" style={{ maxWidth: 360 }}>
            <div className="alert alert--danger" style={{ marginBottom: 14 }}>{error}</div>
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