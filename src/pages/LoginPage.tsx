import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  CalendarCheck, CheckCircle2, Eye, EyeOff, Lock, Mail, Phone, Smartphone, UserRound,
} from 'lucide-react'
import { isNativeApp } from '../lib/platform'
import { useAuth } from '../auth/AuthContext'
import { Spinner } from '../components/ui'
import { useTheme } from '../hooks/useTheme'
import { normalizeIndiaPhone } from '../lib/auth-redirect'
import { supabaseConfigured } from '../lib/supabase'

type PortalTab = 'admin' | 'employee'
type AdminMode = 'signin' | 'signup' | 'phone'
type PhoneStep = 'number' | 'otp'

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.083 36 24 36c-5.514 0-10-4.486-10-10s4.486-10 10-10c2.79 0 5.316 1.147 7.138 2.993l5.657-5.657C34.046 10.089 29.268 8 24 8 12.955 8 4 16.955 4 28s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 16.108 18.961 14 24 14c2.79 0 5.316 1.147 7.138 2.993l5.657-5.657C34.046 10.089 29.268 8 24 8 16.318 8 9.656 12.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.148 0-9.546-3.153-11.387-7.627l-6.58 5.07C9.503 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.57l.003-.002 6.19 5.238C36.971 41.205 44 36 44 28c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  )
}

export function LoginPage() {
  const {
    loading, admin, employee,
    loginAdmin, registerAdmin, loginWithGoogle, sendPhoneOtp, verifyPhoneOtp, loginEmployee,
  } = useAuth()
  const { theme, setTheme, resolved } = useTheme()
  const [portalTab, setPortalTab] = useState<PortalTab>('admin')
  const [adminMode, setAdminMode] = useState<AdminMode>('signin')
  const [phoneStep, setPhoneStep] = useState<PhoneStep>('number')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [empCode, setEmpCode] = useState('')
  const [pin, setPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && admin) return <Navigate to="/admin" replace />
  if (!loading && employee) return <Navigate to="/employee" replace />

  if (loading) {
    return (
      <div className="boot-screen">
        <div className="boot-screen__inner">
          <div className="boot-screen__logo" aria-hidden>
            <CalendarCheck size={22} />
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Spinner size={16} />
            Starting Attivro…
          </div>
        </div>
      </div>
    )
  }

  function resetAdminAuth(mode: AdminMode) {
    setAdminMode(mode)
    setPhoneStep('number')
    setError('')
    setInfo('')
    setOtp('')
  }

  async function onAdminSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (adminMode === 'signin') {
        await loginAdmin(email.trim(), password)
      } else if (adminMode === 'signup') {
        if (password.length < 6) throw new Error('Password must be at least 6 characters')
        if (password !== password2) throw new Error('Passwords do not match')
        await registerAdmin(email.trim(), password, displayName.trim() || undefined)
      } else if (phoneStep === 'number') {
        await sendPhoneOtp(phone)
        setPhoneStep('otp')
        setInfo(`OTP sent to ${normalizeIndiaPhone(phone)}`)
      } else {
        await verifyPhoneOtp(phone, otp)
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Failed'
      if (/check your email/i.test(raw)) setInfo(raw)
      else setError(raw)
    } finally {
      setBusy(false)
    }
  }

  async function onEmployeeSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await loginEmployee(empCode.trim(), pin)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  async function onGoogle() {
    setError('')
    setBusy(true)
    try {
      await loginWithGoogle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed')
      setBusy(false)
    }
  }

  const adminTitle = adminMode === 'signup' ? 'Create account' : adminMode === 'phone' ? 'Mobile sign in' : 'Sign in'
  const adminSub = adminMode === 'signup'
    ? 'Start with email — add warehouses after login'
    : adminMode === 'phone'
      ? 'We will send a one-time code (India +91)'
      : 'Welcome back to Attivro'

  return (
    <div className="login-fexo">
      <div className="login-fexo__bg" aria-hidden />

      <div className="login-fexo__layout">
        <aside className="login-fexo__hero">
          <div className="login-fexo__hero-brand">
            <div className="login-fexo__logo"><CalendarCheck size={22} /></div>
            <span>Attivro</span>
          </div>
          <h2 className="login-fexo__headline">
            Attendance, salary &amp; reports — <em>one dashboard</em>
          </h2>
          <p className="login-fexo__lead">
            Mark daily attendance, run payroll, track advances, and export Excel — built for warehouses and field teams.
          </p>
          <ul className="login-fexo__bullets">
            <li><CheckCircle2 size={16} /> Multi-warehouse · role-based admin</li>
            <li><CheckCircle2 size={16} /> Employee PIN portal on mobile</li>
            <li><CheckCircle2 size={16} /> Excel reports &amp; holiday assist</li>
          </ul>
        </aside>

        <div className="login-fexo__panel">
          <div className="login-fexo__portal-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={portalTab === 'admin'}
              className={portalTab === 'admin' ? 'is-active' : ''}
              onClick={() => { setPortalTab('admin'); resetAdminAuth('signin') }}
            >
              <Lock size={15} /> Admin account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portalTab === 'employee'}
              className={portalTab === 'employee' ? 'is-active' : ''}
              onClick={() => { setPortalTab('employee'); setError(''); setInfo('') }}
            >
              <UserRound size={15} /> Employee PIN
            </button>
          </div>

          {portalTab === 'admin' ? (
            <>
              <h1 className="login-fexo__title">{adminTitle}</h1>
              <p className="login-fexo__subtitle">{adminSub}</p>

              {!supabaseConfigured && (
                <div className="alert alert--warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</div>
              )}

              <form onSubmit={onAdminSubmit} className="login-fexo__form">
                {adminMode === 'signup' && (
                  <div className="field">
                    <label htmlFor="reg-name">Your name (optional)</label>
                    <input id="reg-name" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Rahul Sharma" />
                  </div>
                )}

                {(adminMode === 'signin' || adminMode === 'signup') && (
                  <>
                    <div className="field">
                      <label htmlFor="login-email">Email</label>
                      <div className="login-fexo__input-wrap">
                        <Mail size={16} className="login-fexo__input-icon" />
                        <input
                          id="login-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="you@company.com"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="login-password">Password</label>
                      <div className="login-fexo__input-wrap">
                        <Lock size={16} className="login-fexo__input-icon" />
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete={adminMode === 'signup' ? 'new-password' : 'current-password'}
                          placeholder="••••••••"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="login-fexo__eye"
                          onClick={() => setShowPassword(v => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    {adminMode === 'signup' && (
                      <div className="field">
                        <label htmlFor="login-password2">Confirm password</label>
                        <input
                          id="login-password2"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          placeholder="Repeat password"
                          value={password2}
                          onChange={e => setPassword2(e.target.value)}
                        />
                      </div>
                    )}
                  </>
                )}

                {adminMode === 'phone' && (
                  <>
                    <div className="field">
                      <label htmlFor="login-phone">Mobile number</label>
                      <div className="login-fexo__input-wrap">
                        <Phone size={16} className="login-fexo__input-icon" />
                        <input
                          id="login-phone"
                          type="tel"
                          required
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="10-digit mobile"
                          value={phone}
                          disabled={phoneStep === 'otp'}
                          onChange={e => setPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    {phoneStep === 'otp' && (
                      <div className="field">
                        <label htmlFor="login-otp">OTP</label>
                        <input
                          id="login-otp"
                          required
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit code"
                          value={otp}
                          onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        />
                      </div>
                    )}
                  </>
                )}

                {info && <div className="alert alert--ok">{info}</div>}
                {error && <div className="alert alert--danger">{error}</div>}

                <button
                  type="submit"
                  className={`btn login-fexo__primary${busy ? ' is-loading' : ''}`}
                  disabled={busy}
                >
                  {busy && <Spinner size={16} />}
                  {adminMode === 'signup' ? 'Create account' : adminMode === 'phone'
                    ? (phoneStep === 'otp' ? 'Verify & sign in' : 'Send OTP')
                    : 'Sign in'}
                </button>
              </form>

              {(adminMode === 'signin' || adminMode === 'signup') && (
                <>
                  <div className="login-fexo__or"><span>OR</span></div>
                  <button type="button" className="login-fexo__google" disabled={busy} onClick={onGoogle}>
                    <GoogleMark />
                    Continue with Google
                  </button>
                  <button
                    type="button"
                    className="login-fexo__link-btn"
                    onClick={() => resetAdminAuth('phone')}
                  >
                    Continue with mobile number
                  </button>
                </>
              )}

              {adminMode === 'phone' && (
                <button type="button" className="login-fexo__link-btn" onClick={() => resetAdminAuth('signin')}>
                  Back to email sign in
                </button>
              )}

              <p className="login-fexo__switch">
                {adminMode === 'signup' ? (
                  <>Already have an account?{' '}
                    <button type="button" onClick={() => resetAdminAuth('signin')}>Sign in</button>
                  </>
                ) : (
                  <>Don&apos;t have an account?{' '}
                    <button type="button" onClick={() => resetAdminAuth('signup')}>Create one — it&apos;s free</button>
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <h1 className="login-fexo__title">Employee sign in</h1>
              <p className="login-fexo__subtitle">Code &amp; PIN from your admin</p>
              <form onSubmit={onEmployeeSubmit} className="login-fexo__form">
                <div className="field">
                  <label htmlFor="login-emp">Employee code</label>
                  <input id="login-emp" required placeholder="EMP001" value={empCode} onChange={e => setEmpCode(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="login-pin">PIN</label>
                  <div className="login-fexo__input-wrap">
                    <input
                      id="login-pin"
                      type={showPin ? 'text' : 'password'}
                      required
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="4–6 digits"
                      value={pin}
                      onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                    <button type="button" className="login-fexo__eye" onClick={() => setShowPin(v => !v)}>
                      {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                {error && <div className="alert alert--danger">{error}</div>}
                <button type="submit" className={`btn login-fexo__primary${busy ? ' is-loading' : ''}`} disabled={busy}>
                  {busy && <Spinner size={16} />}
                  Sign in
                </button>
              </form>
            </>
          )}

          {!isNativeApp() && (
            <Link to="/download" className="login-fexo__apk">
              <Smartphone size={16} /> Android app
            </Link>
          )}

          <div className="login-fexo__theme">
            <span>Theme · {resolved}</span>
            <div role="group" aria-label="Theme">
              {(['light', 'dark', 'system'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  className={theme === t ? 'is-on' : ''}
                  onClick={() => setTheme(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <p className="login-fexo__legal">
            By continuing you agree to your organization&apos;s acceptable use policy.
          </p>
        </div>
      </div>
    </div>
  )
}