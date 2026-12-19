import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { Spinner } from '../../components/ui'
import { isNativeApp } from '../../lib/platform'

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { CheckEmailMobileContent } from '../../mobile/app/auth/CheckEmailMobileContent'

export function CheckEmailPage() {
  return <NativePageSwitch mobile={CheckEmailMobileContent} desktop={CheckEmailPageDesktop} />
}

function CheckEmailPageDesktop() {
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
    <AuthScreenShell
      title="Confirm your email"
      subtitle={email ? `We sent a link to ${email}. Open it to activate your account.` : 'Check your inbox for the confirmation link.'}
      backHref="/"
      backLabel="Back to sign in"
      showBrand={!isNativeApp()}
    >
      <div className="auth-field" aria-hidden>
        <div className="auth-field__control" style={{ justifyContent: 'center', minHeight: 56 }}>
          <Mail size={22} aria-hidden />
        </div>
      </div>
      <p className="text-muted" style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>
        After confirming you will land in Attivro. If nothing happens, sign in with the same email and password.
      </p>
      {info && <div className="alert alert--ok">{info}</div>}
      {error && <div className="alert alert--danger">{error}</div>}
      {email && (
        <button type="button" className={`auth-btn auth-btn--ghost${busy ? ' is-loading' : ''}`} disabled={busy} onClick={onResend}>
          {busy && <Spinner size={16} />}
          Resend email
        </button>
      )}
      <Link to="/" className="auth-btn auth-btn--primary" style={{ textAlign: 'center', textDecoration: 'none' }}>
        Back to sign in
      </Link>
    </AuthScreenShell>
  )
}