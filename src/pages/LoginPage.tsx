import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  Building2, CalendarCheck, ClipboardCheck, Eye, EyeOff, Lock, Mail, Smartphone, UserRound, Users,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Spinner } from '../components/ui'
import { useTheme } from '../hooks/useTheme'
import { useResetGoogleRedirectState } from '../hooks/useResetGoogleRedirectState'
import { AdminRegisterForm } from '../components/auth/AdminRegisterForm'
import { useAuthCapabilities } from '../lib/auth-capabilities'
import { authFeatures, normalizeIndiaPhone, registrationEnabled } from '../lib/auth-redirect'
import {
  firstLoginFieldError,
  validateAdminEmailLogin,
  type LoginFieldErrors,
} from '../lib/login-validation'
import { isNativeApp } from '../lib/platform'
import { NativeLoginExperience } from './auth/NativeLoginExperience'
import { supabaseConfigured } from '../lib/supabase'

type PortalTab = 'admin' | 'employee'
type AdminAccountTab = 'signin' | 'register'
type AdminMode = 'email' | 'phone'
type PhoneStep = 'number' | 'otp'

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

export function LoginPage() {
  const {
    loading, admin, employee,
    loginAdmin, loginWithGoogle, sendPhoneOtp, verifyPhoneOtp, loginEmployee,
  } = useAuth()
  const { theme, setTheme } = useTheme()
  const { data: caps } = useAuthCapabilities()
  const regOpen = caps?.registration ?? registrationEnabled()
  const showGoogle = authFeatures.google && caps?.google !== false
  const showPhone = authFeatures.phone && !!caps?.phone

  const [portalTab, setPortalTab] = useState<PortalTab>('admin')
  const [adminAccountTab, setAdminAccountTab] = useState<AdminAccountTab>('signin')
  const [adminMode, setAdminMode] = useState<AdminMode>('email')
  const [phoneStep, setPhoneStep] = useState<PhoneStep>('number')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [empCode, setEmpCode] = useState('')
  const [pin, setPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})
  useResetGoogleRedirectState(setGoogleBusy)

  if (!loading && admin) return <Navigate to="/admin" replace />
  if (!loading && employee) return <Navigate to="/employee" replace />

  if (!loading && isNativeApp()) {
    return <NativeLoginExperience />
  }

  if (loading) {
    return (
      <div className="boot-screen">
        <div className="boot-screen__inner">
          <div className="boot-screen__logo" aria-hidden><CalendarCheck size={22} /></div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Spinner size={16} /> Starting Attivro…
          </div>
        </div>
      </div>
    )
  }

  async function onAdminSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    setFieldErrors({})
    if (busy) return
    if (adminMode === 'email') {
      const v = validateAdminEmailLogin(email, password)
      if (firstLoginFieldError(v)) {
        setFieldErrors(v)
        const id = firstLoginFieldError(v) === 'email' ? 'login-email' : 'login-password'
        document.getElementById(id)?.focus({ preventScroll: true })
        return
      }
    }
    setBusy(true)
    try {
      if (adminMode === 'email') {
        await loginAdmin(email.trim(), password)
      } else if (phoneStep === 'number') {
        await sendPhoneOtp(phone)
        setPhoneStep('otp')
        setInfo(`OTP sent to ${normalizeIndiaPhone(phone)}`)
      } else {
        await verifyPhoneOtp(phone, otp)
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Failed'
      if (/unsupported phone|provider is not enabled/i.test(raw)) {
        setError('Phone login is not enabled on the server yet. Use email or Google, or ask your admin to enable Phone in Supabase.')
      } else if (/invalid login|invalid credentials/i.test(raw)) {
        setError('Invalid email or password')
      } else {
        setError(raw)
      }
    } finally {
      setBusy(false)
    }
  }

  async function onEmployeeSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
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
    setGoogleBusy(true)
    try {
      await loginWithGoogle()
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Google sign-in failed'
      if (/provider is not enabled|unsupported provider/i.test(raw)) {
        setError('Google login is not enabled yet. Enable Google in Supabase → Authentication → Providers, then try again.')
      } else {
        setError(raw)
      }
      setGoogleBusy(false)
    }
  }

  const formTitle = (() => {
    if (portalTab === 'employee') return 'Employee login'
    if (adminAccountTab === 'register' && regOpen) return 'Create your Attivro account'
    if (adminMode === 'phone') return phoneStep === 'otp' ? 'Verify OTP' : 'Login with mobile'
    return 'Login to Attivro'
  })()

  return (
    <div className={`auth-gate${isNativeApp() ? ' auth-gate--native' : ''}`}>
      <div className="auth-gate__bg" aria-hidden>
        <div className="auth-gate__mesh" />
        <div className="auth-gate__grid-lines" />
        <div className="auth-gate__map-deco" />
        <div className="auth-gate__orb auth-gate__orb--a" />
        <div className="auth-gate__orb auth-gate__orb--b" />
        <div className="auth-gate__orb auth-gate__orb--c" />
        <div className="auth-gate__vignette" />
        <div className="auth-gate__noise" />
      </div>

      <div className="auth-gate__theme-float" role="group" aria-label="Color theme">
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

      <div
        className="auth-gate__split"
        data-tall={portalTab === 'admin' && adminAccountTab === 'register' ? 'true' : undefined}
      >
        <aside className="auth-gate__promo">
          <div className="auth-gate__promo-brand">
            <div className="auth-gate__mark" aria-hidden><CalendarCheck size={18} /></div>
            Attivro
          </div>
          <h1>Run attendance &amp; payroll in 3 simple steps</h1>
          <ul className="auth-gate__steps">
            <li className="auth-gate__step" style={{ ['--i' as string]: 0 }}>
              <div className="auth-gate__step-icon" aria-hidden><Building2 size={20} /></div>
              <div>
                <strong>Create workspace</strong>
                <span>Sign up and set up your company in minutes.</span>
              </div>
            </li>
            <li className="auth-gate__step" style={{ ['--i' as string]: 1 }}>
              <div className="auth-gate__step-icon" aria-hidden><Users size={20} /></div>
              <div>
                <strong>Add sites &amp; team</strong>
                <span>Employees, roles, and warehouse locations.</span>
              </div>
            </li>
            <li className="auth-gate__step" style={{ ['--i' as string]: 2 }}>
              <div className="auth-gate__step-icon" aria-hidden><ClipboardCheck size={20} /></div>
              <div>
                <strong>Mark &amp; export</strong>
                <span>Daily attendance, salary, and Excel reports.</span>
              </div>
            </li>
          </ul>
        </aside>

        <div className="auth-gate__promo-mobile">
          <div className="auth-gate__mark" aria-hidden><CalendarCheck size={16} /></div>
          Attivro
        </div>

        <main
          className="auth-gate__form-panel"
          data-portal={portalTab}
          data-register={portalTab === 'admin' && adminAccountTab === 'register' ? 'true' : undefined}
        >
            <div className="auth-gate__form-head">
            {isNativeApp() && portalTab === 'admin' && adminAccountTab === 'signin' && adminMode === 'email' ? (
              <div className="auth-gate__mobile-hero">
                <div className="auth-gate__mark auth-gate__mark--lg" aria-hidden><CalendarCheck size={22} /></div>
                <h2>Welcome back</h2>
                <p className="auth-gate__subtitle">Sign in to manage your workspace.</p>
              </div>
            ) : (
              <>
                <h2>{formTitle}</h2>
                <p className="auth-gate__subtitle">
                  {portalTab === 'employee'
                    ? 'Enter your employee code and PIN'
                    : adminAccountTab === 'register' && regOpen
                      ? 'No credit card required'
                      : 'Use your registered admin credentials'}
                </p>
              </>
            )}

            <nav className="auth-gate__portal-pills" role="tablist" aria-label="Portal">
              <button
                type="button"
                role="tab"
                aria-selected={portalTab === 'admin'}
                className={portalTab === 'admin' ? 'is-active' : ''}
                onClick={() => { setPortalTab('admin'); setError(''); setInfo('') }}
              >
                Administrator
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={portalTab === 'employee'}
                className={portalTab === 'employee' ? 'is-active' : ''}
                onClick={() => { setPortalTab('employee'); setError(''); setInfo('') }}
              >
                Employee
              </button>
            </nav>

            </div>

            <div className="auth-gate__form-scroll">
            <div
              className="auth-gate__form-slot"
              key={`${portalTab}-${adminAccountTab}-${adminMode}`}
            >
            {portalTab === 'admin' ? (
              adminAccountTab === 'register' && regOpen ? (
                <AdminRegisterForm
                  variant="gate"
                  compactSwitch
                  hideHeader
                  onSwitchSignIn={() => setAdminAccountTab('signin')}
                />
              ) : (
                <>
                  {!supabaseConfigured && (
                    <div className="alert alert--warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</div>
                  )}

                  <form onSubmit={onAdminSubmit} className="auth-gate__form" noValidate>
                    {adminMode === 'email' ? (
                      <>
                        <div className="field">
                          <label htmlFor="login-email">Email address</label>
                          <div className={`auth-gate__field${fieldErrors.email ? ' is-invalid' : ''}`}>
                            <Mail size={16} className="auth-gate__field-icon" />
                            <input
                              id="login-email"
                              type="email"
                              autoComplete="email"
                              placeholder="Enter your email"
                              value={email}
                              aria-invalid={fieldErrors.email ? true : undefined}
                              onChange={e => {
                                setEmail(e.target.value)
                                if (fieldErrors.email) setFieldErrors(f => ({ ...f, email: undefined }))
                              }}
                            />
                          </div>
                          {fieldErrors.email && (
                            <p className="field-error" role="alert">{fieldErrors.email}</p>
                          )}
                        </div>
                        <div className="field">
                          <label htmlFor="login-password">Password</label>
                          <div className={`auth-gate__field${fieldErrors.password ? ' is-invalid' : ''}`}>
                            <Lock size={16} className="auth-gate__field-icon" />
                            <input
                              id="login-password"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="current-password"
                              placeholder="Enter your password"
                              value={password}
                              aria-invalid={fieldErrors.password ? true : undefined}
                              onChange={e => {
                                setPassword(e.target.value)
                                if (fieldErrors.password) setFieldErrors(f => ({ ...f, password: undefined }))
                              }}
                            />
                            <button
                              type="button"
                              className="auth-gate__field-toggle"
                              onClick={() => setShowPassword(v => !v)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>
                          {fieldErrors.password && (
                            <p className="field-error" role="alert">{fieldErrors.password}</p>
                          )}
                        </div>
                        <div className="auth-gate__forgot">
                          <Link to="/auth/forgot-password" className="auth-gate__link">Forgot password?</Link>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="field">
                          <label htmlFor="login-phone">Mobile number</label>
                          <div className="auth-gate__field auth-gate__field--phone">
                            <span className="auth-gate__dial" aria-hidden>+91</span>
                            <input
                              id="login-phone"
                              type="tel"
                              required
                              inputMode="tel"
                              autoComplete="tel-national"
                              placeholder="10-digit number"
                              value={phone}
                              disabled={phoneStep === 'otp'}
                              onChange={e => setPhone(e.target.value)}
                            />
                          </div>
                          <p className="auth-gate__hint">Requires Phone provider enabled in Supabase.</p>
                        </div>
                        {phoneStep === 'otp' && (
                          <div className="field">
                            <label htmlFor="login-otp">Verification code</label>
                            <div className="auth-gate__field auth-gate__field--plain">
                              <input
                                id="login-otp"
                                required
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="6-digit OTP"
                                value={otp}
                                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {info && <div className="alert alert--ok">{info}</div>}
                    {error && <div className="alert alert--danger">{error}</div>}

                    <button type="submit" className={`auth-gate__btn${busy ? ' is-loading' : ''}`} disabled={busy || googleBusy}>
                      {busy && <Spinner size={16} />}
                      {adminMode === 'phone'
                        ? (phoneStep === 'otp' ? 'Verify & continue' : 'Send code')
                        : 'Sign in'}
                    </button>
                  </form>

                  {adminMode === 'email' && showGoogle && (
                    <>
                      <div className="auth-gate__divider">OR</div>
                      <button type="button" className="auth-gate__oauth" disabled={googleBusy || busy} onClick={onGoogle}>
                        {googleBusy ? <Spinner size={16} /> : <GoogleMark />}
                        {googleBusy ? 'Redirecting…' : 'Continue with Google'}
                      </button>
                    </>
                  )}

                  {adminMode === 'email' && showPhone && (
                    <button
                      type="button"
                      className="auth-gate__btn auth-gate__btn--dark"
                      onClick={() => { setAdminMode('phone'); setPhoneStep('number'); setError(''); setInfo('') }}
                    >
                      Login with OTP
                    </button>
                  )}

                  {adminMode === 'phone' && (
                    <button
                      type="button"
                      className="auth-gate__ghost-btn"
                      onClick={() => { setAdminMode('email'); setError(''); setInfo('') }}
                    >
                      Sign in with email instead
                    </button>
                  )}

                </>
              )
            ) : (
              <>
              <form onSubmit={onEmployeeSubmit} className="auth-gate__form" noValidate>
                <div className="field">
                  <label htmlFor="login-emp">Employee code <span className="auth-gate__req">*</span></label>
                  <div className="auth-gate__field auth-gate__field--plain">
                    <UserRound size={16} className="auth-gate__field-icon" />
                    <input
                      id="login-emp"
                      required
                      autoComplete="off"
                      placeholder="EMP001"
                      value={empCode}
                      onChange={e => setEmpCode(e.target.value)}
                      style={{ paddingLeft: 36 }}
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="login-pin">PIN <span className="auth-gate__req">*</span></label>
                  <div className="auth-gate__field auth-gate__field--plain">
                    <Lock size={16} className="auth-gate__field-icon" />
                    <input
                      id="login-pin"
                      type={showPin ? 'text' : 'password'}
                      required
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={6}
                      placeholder="4–6 digits"
                      value={pin}
                      onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      style={{ paddingLeft: 36 }}
                    />
                    <button
                      type="button"
                      className="auth-gate__field-toggle"
                      onClick={() => setShowPin(v => !v)}
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                {error && <div className="alert alert--danger">{error}</div>}
                <button type="submit" className={`auth-gate__btn${busy ? ' is-loading' : ''}`} disabled={busy}>
                  {busy && <Spinner size={16} />}
                  Login
                </button>
              </form>
              <div className="auth-gate__form-balance" aria-hidden>
                <div className="auth-gate__balance-forgot" />
                <div className="auth-gate__balance-or" />
                <div className="auth-gate__balance-oauth" />
                {showPhone && <div className="auth-gate__balance-otp" />}
              </div>
              </>
            )}
            </div>
            </div>

            <div className="auth-gate__form-swap" aria-live="polite">
              {portalTab === 'admin' && regOpen && adminAccountTab === 'signin' ? (
                <p className="auth-gate__swap">
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => { setAdminAccountTab('register'); setError(''); setInfo('') }}
                  >
                    Create an account
                  </button>
                </p>
              ) : portalTab === 'admin' && regOpen && adminAccountTab === 'register' ? (
                <p className="auth-gate__swap">
                  Already have an account?{' '}
                  <button type="button" onClick={() => { setAdminAccountTab('signin'); setError('') }}>
                    Sign in
                  </button>
                </p>
              ) : portalTab === 'admin' && !regOpen ? (
                <p className="auth-gate__swap">Need access? Ask your organization admin for an invite.</p>
              ) : portalTab === 'employee' ? (
                <p className="auth-gate__swap auth-gate__swap--employee">PIN reset? Contact your site admin.</p>
              ) : null}
            </div>

            {!isNativeApp() && (
              <footer className="auth-gate__form-foot">
                <Link to="/download" className="auth-gate__apk-row">
                  <Smartphone size={16} strokeWidth={2} aria-hidden />
                  <span>Get the Android app</span>
                </Link>
              </footer>
            )}
        </main>
      </div>
    </div>
  )
}