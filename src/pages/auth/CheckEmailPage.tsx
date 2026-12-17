import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CalendarCheck, Mail } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Spinner } from '../../components/ui'

export function CheckEmailPage() {
  const location = useLocation()
  const { resendSignupEmail } = useAuth()
  const email = (location.state as { email?: string } | null)?.email ?? ''
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')

  async function onResend() {
    if (!email) {
      setError('Go back and register again if you do not remember the email.')
      return
    }
    setBusy(true)
    setError('')
    setInfo('')
    try {
      await resendSignupEmail(email)
      setInfo('Confirmation email sent again.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resend')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-check">
      <div className="auth-check__card glass-card">
        <div className="auth-check__icon"><Mail size={28} /></div>
        <div className="auth-check__brand">
          <CalendarCheck size={18} /> Attivro
        </div>
        <h1>Confirm your email</h1>
        <p>
          {email
            ? <>We sent a link to <strong>{email}</strong>. Open it to activate your account, then you can set up your company.</>
            : <>Optional verification email resent. Sign-in does not require this step when Confirm email is off in Supabase.</>}
        </p>
        <p className="auth-check__hint">
          After confirming you will land in Attivro. If nothing happens, sign in with the same email and password.
        </p>
        {info && <div className="alert alert--ok" style={{ marginTop: 12 }}>{info}</div>}
        {error && <div className="alert alert--danger" style={{ marginTop: 12 }}>{error}</div>}
        <div className="auth-check__actions">
          {email && (
            <button type="button" className="btn btn--ghost auth-check__btn" disabled={busy} onClick={onResend}>
              {busy ? <Spinner size={16} /> : 'Resend email'}
            </button>
          )}
          <Link to="/" className="btn btn--primary auth-check__btn">Back to sign in</Link>
        </div>
      </div>
    </div>
  )
}