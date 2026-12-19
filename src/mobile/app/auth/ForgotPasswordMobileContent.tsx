import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { AuthScreenShell } from '../../../components/auth/AuthScreenShell'
import { Spinner } from '../../../components/ui'
import { NativeMobileAppProvider } from '../../integration/NativeMobileAppProvider'
import { MobileAuthShell } from '../../components/MobileShell'

export function ForgotPasswordMobileContent() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setEmailError('')
    const trimmed = email.trim()
    if (!trimmed) {
      setEmailError('Email is required')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Enter a valid email address')
      return
    }
    setBusy(true)
    try {
      await requestPasswordReset(trimmed)
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  const body = (
    <AuthScreenShell
      title="Forgot password"
      subtitle="We will email a reset link if an account exists for that address."
      backHref="/"
      backLabel="Back to sign in"
      showBrand={false}
      embedded
    >
      {error && <div className="alert alert--danger">{error}</div>}
      {done ? (
        <div className="alert alert--ok">
          If that email is registered, check your inbox for the reset link.
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="fp-email-m">Email address</label>
            <div className={`auth-field__control${emailError ? ' is-invalid' : ''}`}>
              <Mail size={16} aria-hidden />
              <input
                id="fp-email-m"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={e => {
                  setEmail(e.target.value)
                  if (emailError) setEmailError('')
                }}
              />
            </div>
            {emailError && <p className="field-error" role="alert">{emailError}</p>}
          </div>
          <button type="submit" className={`auth-btn auth-btn--primary${busy ? ' is-loading' : ''}`} disabled={busy}>
            {busy && <Spinner size={16} />}
            Send reset link
          </button>
        </form>
      )}
      <Link to="/" className="auth-btn auth-btn--ghost" style={{ textAlign: 'center', textDecoration: 'none', marginTop: 8 }}>
        Back to sign in
      </Link>
    </AuthScreenShell>
  )

  return (
    <NativeMobileAppProvider>
      <MobileAuthShell mode="app">{body}</MobileAuthShell>
    </NativeMobileAppProvider>
  )
}