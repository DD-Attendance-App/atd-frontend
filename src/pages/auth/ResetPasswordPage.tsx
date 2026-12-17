import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { CalendarCheck, Eye, EyeOff, Lock } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Spinner } from '../../components/ui'
import { supabase } from '../../lib/supabase'

export function ResetPasswordPage() {
  const { updatePassword, admin, loading } = useAuth()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!supabase) {
        setError('Auth not configured')
        return
      }
      const hash = window.location.hash
      if (hash.includes('type=recovery') || hash.includes('access_token')) {
        await supabase.auth.getSession()
      }
      const { data } = await supabase.auth.getSession()
      if (!cancelled) {
        setReady(Boolean(data.session))
        if (!data.session) setError('Reset link expired. Request a new one.')
      }
    })()
    return () => { cancelled = true }
  }, [])

  if (!loading && admin) return <Navigate to="/admin" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      await updatePassword(password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-split auth-split--narrow">
      <div className="auth-split__glow" aria-hidden />
      <div className="auth-split__panel-wrap">
        <div className="auth-split__panel glass-card">
          <div className="auth-split__brand auth-split__brand--center">
            <div className="auth-split__logo"><CalendarCheck size={20} /></div>
            <span>Attivro</span>
          </div>
          <h2 className="auth-split__title">Set new password</h2>
          <p className="auth-split__subtitle">Choose a strong password for your account.</p>

          {error && <div className="alert alert--danger">{error}</div>}

          {ready ? (
            <form onSubmit={onSubmit} className="auth-split__form">
              <div className="field">
                <label htmlFor="rp-pw">New password</label>
                <div className="auth-input">
                  <Lock size={16} />
                  <input
                    id="rp-pw"
                    type={show ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button type="button" className="auth-input__eye" onClick={() => setShow(v => !v)}>
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="field">
                <label htmlFor="rp-confirm">Confirm password</label>
                <input
                  id="rp-confirm"
                  type={show ? 'text' : 'password'}
                  required
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                />
              </div>
              <button type="submit" className={`btn auth-split__cta${busy ? ' is-loading' : ''}`} disabled={busy}>
                {busy && <Spinner size={16} />}
                Update password
              </button>
            </form>
          ) : !error ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, margin: '12px 0' }}>
              <Spinner size={16} />
              Verifying reset link…
            </div>
          ) : null}

          <p className="auth-split__switch">
            <Link to="/auth/forgot-password">Request new link</Link>
            {' · '}
            <Link to="/">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}