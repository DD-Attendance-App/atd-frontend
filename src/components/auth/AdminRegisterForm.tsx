import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Spinner } from '../ui'
import { useAuthCapabilities } from '../../lib/auth-capabilities'
import { authFeatures } from '../../lib/auth-redirect'
import { supabaseConfigured } from '../../lib/supabase'
import { useResetGoogleRedirectState } from '../../hooks/useResetGoogleRedirectState'

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

function passwordStrength(pw: string) {
  let score = 0
  if (pw.length >= 6) score++
  if (pw.length >= 10) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Strong']
  return { score, label: labels[score] ?? '' }
}

type Props = {
  onSwitchSignIn?: () => void
  compactSwitch?: boolean
  hideHeader?: boolean
  variant?: 'split' | 'gate' | 'screen'
}

export function AdminRegisterForm({ compactSwitch, hideHeader, variant = 'split', onSwitchSignIn }: Props) {
  void onSwitchSignIn
  const gate = variant === 'gate'
  const screen = variant === 'screen'
  const { registerAdmin, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const { data: caps } = useAuthCapabilities()
  const showGoogle = authFeatures.google && caps?.google !== false

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  useResetGoogleRedirectState(setGoogleBusy)
  const strength = passwordStrength(password)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('Full name is required')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      await registerAdmin(email.trim(), password, name.trim())
      navigate('/admin/onboarding', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  async function onGoogle() {
    setError('')
    setGoogleBusy(true)
    try {
      await loginWithGoogle()
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Google sign-in failed'
      if (/provider is not enabled|unsupported provider/i.test(raw)) {
        setError('Enable Google in Supabase → Authentication → Providers, then try again.')
      } else {
        setError(raw)
      }
      setGoogleBusy(false)
    }
  }

  const formClass = gate ? 'auth-gate__form' : screen ? '' : 'auth-split__form'
  const btnClass = gate ? 'auth-gate__btn' : screen ? 'auth-btn auth-btn--primary' : 'btn auth-split__cta'

  function FieldWrap({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
    if (screen) {
      return (
        <div className="auth-field__control">
          {icon}
          {children}
        </div>
      )
    }
    if (!gate) {
      return <div className="auth-input">{icon}{children}</div>
    }
    return (
      <div className="auth-gate__field auth-gate__field--plain">
        {icon}
        {children}
      </div>
    )
  }

  return (
    <>
      {!hideHeader && !gate && (
        <header className="auth-split__intro">
          <h2 className="auth-split__title">Create account</h2>
          <p className="auth-split__subtitle">Create your workspace · no credit card</p>
        </header>
      )}

      {!supabaseConfigured && (
        <div className="alert alert--warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</div>
      )}

      <form onSubmit={onSubmit} className={formClass} noValidate={screen || gate}>
        <div className={screen ? 'auth-field' : 'field'}>
          <label htmlFor="reg-name">Full name</label>
          <FieldWrap icon={gate ? <User size={16} className="auth-gate__field-icon" /> : <User size={16} />}>
            <input
              id="reg-name"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
              style={gate ? { paddingLeft: 36 } : undefined}
            />
          </FieldWrap>
        </div>
        <div className={screen ? 'auth-field' : 'field'}>
          <label htmlFor="reg-email">Email</label>
          <FieldWrap icon={gate ? <Mail size={16} className="auth-gate__field-icon" /> : <Mail size={16} />}>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={gate ? { paddingLeft: 36 } : undefined}
            />
          </FieldWrap>
        </div>
        <div className={screen ? 'auth-field' : 'field'}>
          <label htmlFor="reg-password">Password</label>
          {screen ? (
            <div className="auth-field__control">
              <Lock size={16} aria-hidden />
              <input
                id="reg-password"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
              <button type="button" className="auth-field__toggle" onClick={() => setShowPw(v => !v)}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          ) : gate ? (
            <div className="auth-gate__field auth-gate__field--plain">
              <Lock size={16} className="auth-gate__field-icon" />
              <input
                id="reg-password"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{ paddingLeft: 36 }}
              />
              <button type="button" className="auth-gate__field-toggle" onClick={() => setShowPw(v => !v)}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          ) : (
            <div className="auth-input">
              <Lock size={16} />
              <input
                id="reg-password"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
              <button type="button" className="auth-input__eye" onClick={() => setShowPw(v => !v)}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          )}
          {password && (
            <div className={gate ? 'auth-gate__strength' : 'auth-strength'}>
              {!gate && <div className="auth-strength__bar" data-score={strength.score} />}
              <span>{strength.label}</span>
            </div>
          )}
        </div>
        <div className={screen ? 'auth-field' : 'field'}>
          <label htmlFor="reg-confirm">Confirm password</label>
          {screen ? (
            <div className="auth-field__control">
              <input
                id="reg-confirm"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
              />
            </div>
          ) : gate ? (
            <div className="auth-gate__field auth-gate__field--plain">
              <input
                id="reg-confirm"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
              />
            </div>
          ) : (
            <input
              id="reg-confirm"
              type={showPw ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
            />
          )}
        </div>

        {error && <div className="alert alert--danger">{error}</div>}

        <button type="submit" className={`${btnClass}${busy ? ' is-loading' : ''}`} disabled={busy}>
          {busy && <Spinner size={16} />}
          Create account
        </button>
      </form>

      {showGoogle && (
        screen ? (
          <>
            <div className="auth-divider">or</div>
            <button type="button" className="auth-oauth" disabled={googleBusy || busy} onClick={onGoogle}>
              {googleBusy ? <Spinner size={16} /> : <GoogleMark />}
              {googleBusy ? 'Signing in…' : 'Continue with Google'}
            </button>
          </>
        ) : gate ? (
          <div className="auth-gate__after-form">
            <div className="auth-gate__divider">OR</div>
            <button type="button" className="auth-gate__oauth" disabled={googleBusy || busy} onClick={onGoogle}>
              {googleBusy ? <Spinner size={16} /> : <GoogleMark />}
              {googleBusy ? 'Redirecting…' : 'Continue with Google'}
            </button>
          </div>
        ) : (
          <div className="auth-split__alt-actions">
            <div className="auth-split__or"><span>or</span></div>
            <button type="button" className="auth-split__google" disabled={googleBusy || busy} onClick={onGoogle}>
              {googleBusy ? <Spinner size={16} /> : <GoogleMark />}
              {googleBusy ? 'Redirecting…' : 'Continue with Google'}
            </button>
          </div>
        )
      )}

      {!compactSwitch && !gate && !screen && (
        <p className="auth-split__switch">
          Already have an account? <Link to="/">Sign in</Link>
        </p>
      )}
    </>
  )
}