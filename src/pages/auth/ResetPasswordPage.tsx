import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { Spinner } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { isNativeApp } from '../../lib/platform'

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { ResetPasswordMobileContent } from '../../mobile/app/auth/ResetPasswordMobileContent'

export function ResetPasswordPage() {
  return <NativePageSwitch mobile={ResetPasswordMobileContent} desktop={ResetPasswordPageDesktop} />
}

function ResetPasswordPageDesktop() {
  const { updatePassword, admin, loading } = useAuth()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [pwError, setPwError] = useState('')
  const [confirmError, setConfirmError] = useState('')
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
    setPwError('')
    setConfirmError('')
    let invalid = false
    if (password.length < 6) {
      setPwError('Password must be at least 6 characters')
      invalid = true
    }
    if (password !== confirm) {
      setConfirmError('Passwords do not match')
      invalid = true
    }
    if (invalid) return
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
    <AuthScreenShell
      title="Set new password"
      subtitle="Choose a strong password for your account."
      backHref="/auth/forgot-password"
      backLabel="Request new link"
      showBrand={!isNativeApp()}
    >
      {error && <div className="alert alert--danger">{error}</div>}

      {ready ? (
        <form onSubmit={onSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="rp-pw">New password</label>
            <div className={`auth-field__control${pwError ? ' is-invalid' : ''}`}>
              <Lock size={16} aria-hidden />
              <input
                id="rp-pw"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={e => {
                  setPassword(e.target.value)
                  if (pwError) setPwError('')
                }}
              />
              <button type="button" className="auth-field__toggle" onClick={() => setShow(v => !v)}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {pwError && <p className="field-error" role="alert">{pwError}</p>}
          </div>
          <div className="auth-field">
            <label htmlFor="rp-confirm">Confirm password</label>
            <div className={`auth-field__control${confirmError ? ' is-invalid' : ''}`}>
              <input
                id="rp-confirm"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={e => {
                  setConfirm(e.target.value)
                  if (confirmError) setConfirmError('')
                }}
              />
            </div>
            {confirmError && <p className="field-error" role="alert">{confirmError}</p>}
          </div>
          <button type="submit" className={`auth-btn auth-btn--primary${busy ? ' is-loading' : ''}`} disabled={busy}>
            {busy && <Spinner size={16} />}
            Update password
          </button>
        </form>
      ) : !error ? (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <Spinner size={16} />
          Verifying reset link…
        </div>
      ) : null}

      <p className="auth-legal" style={{ marginTop: 16 }}>
        <Link to="/">Back to sign in</Link>
      </p>
    </AuthScreenShell>
  )
}