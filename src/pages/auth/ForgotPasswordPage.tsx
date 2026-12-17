import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, Mail } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Spinner } from '../../components/ui'

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await requestPasswordReset(email.trim())
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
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
          <h2 className="auth-split__title">Forgot password</h2>
          <p className="auth-split__subtitle">We&apos;ll email a reset link if the account exists.</p>

          {error && <div className="alert alert--danger">{error}</div>}
          {done ? (
            <div className="alert alert--ok">
              If that email is registered, check your inbox for the reset link.
            </div>
          ) : (
            <form onSubmit={onSubmit} className="auth-split__form">
              <div className="field">
                <label htmlFor="fp-email">Email</label>
                <div className="auth-input">
                  <Mail size={16} />
                  <input
                    id="fp-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" className={`btn auth-split__cta${busy ? ' is-loading' : ''}`} disabled={busy}>
                {busy && <Spinner size={16} />}
                Send reset link
              </button>
            </form>
          )}

          <p className="auth-split__switch">
            <Link to="/">Back to sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}