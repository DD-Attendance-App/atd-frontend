import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { AdminRegisterForm } from '../../components/auth/AdminRegisterForm'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { Spinner } from '../../components/ui'
import { useAuthCapabilities } from '../../lib/auth-capabilities'
import { authFeatures, normalizeIndiaPhone, registrationEnabled } from '../../lib/auth-redirect'
import {
  firstLoginFieldError,
  validateAdminEmailLogin,
  type LoginFieldErrors,
} from '../../lib/login-validation'
import { isDevNativeAuthPreview } from '../../lib/auth-layout'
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

type PortalTab = 'admin' | 'employee'
type AdminAccountTab = 'signin' | 'register'
type AdminMode = 'email' | 'phone'
type PhoneStep = 'number' | 'otp'

export function NativeLoginExperience() {
  const {
    loginAdmin, loginWithGoogle, sendPhoneOtp, verifyPhoneOtp, loginEmployee,
  } = useAuth()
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
  const [empErrors, setEmpErrors] = useState<{ code?: string; pin?: string }>({})
  useResetGoogleRedirectState(setGoogleBusy)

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
        setError('Phone login is not enabled on the server yet. Use email or Google.')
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
    setEmpErrors({})
    const next: { code?: string; pin?: string } = {}
    if (!empCode.trim()) next.code = 'Employee code is required'
    if (!pin.trim()) next.pin = 'PIN is required'
    if (next.code || next.pin) {
      setEmpErrors(next)
      return
    }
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
      setError(/provider is not enabled/i.test(raw)
        ? 'Google login is not enabled on this server yet.'
        : raw)
      setGoogleBusy(false)
    }
  }

  const title = (() => {
    if (portalTab === 'employee') return 'Employee login'
    if (adminAccountTab === 'register' && regOpen) return 'Create your account'
    if (adminMode === 'phone') return phoneStep === 'otp' ? 'Verify OTP' : 'Login with mobile'
    return 'Welcome back'
  })()

  const subtitle = (() => {
    if (portalTab === 'employee') return 'Enter your employee code and PIN.'
    if (adminAccountTab === 'register' && regOpen) return 'Start your workspace in minutes.'
    if (adminMode === 'phone') return phoneStep === 'otp' ? 'Enter the code we sent you.' : 'We will send a one-time password.'
    return 'Sign in to manage your workspace.'
  })()

  const footer = portalTab === 'admin' && regOpen ? (
    adminAccountTab === 'signin' ? (
      <>
        New here?{' '}
        <button
          type="button"
          className="linkish"
          onClick={() => { setAdminAccountTab('register'); setError(''); setInfo('') }}
        >
          Create an account
        </button>
      </>
    ) : (
      <>
        Already have an account?{' '}
        <button type="button" className="linkish" onClick={() => { setAdminAccountTab('signin'); setError('') }}>
          Sign in
        </button>
      </>
    )
  ) : portalTab === 'employee' ? (
    <span>PIN reset? Contact your site admin.</span>
  ) : null

  return (
    <AuthScreenShell
      title={title}
      subtitle={subtitle}
      footer={footer}
      devPreviewBanner={
        isDevNativeAuthPreview()
          ? 'Dev preview: native login shell (session). Clear with ?nativeAuth=0 on the login URL.'
          : undefined
      }
    >
      <nav className="auth-screen__tabs" role="tablist" aria-label="Portal">
        <button
          type="button"
          role="tab"
          aria-selected={portalTab === 'admin'}
          className={portalTab === 'admin' ? 'is-on' : ''}
          onClick={() => {
            setPortalTab('admin')
            setError('')
            setInfo('')
          }}
        >
          Administrator
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={portalTab === 'employee'}
          className={portalTab === 'employee' ? 'is-on' : ''}
          onClick={() => {
            setPortalTab('employee')
            setError('')
            setInfo('')
            if (empCode.includes('@')) setEmpCode('')
          }}
        >
          Employee
        </button>
      </nav>

      {portalTab === 'admin' && adminAccountTab === 'register' && regOpen ? (
        <AdminRegisterForm variant="screen" onSwitchSignIn={() => setAdminAccountTab('signin')} />
      ) : portalTab === 'admin' ? (
        <>
          {!supabaseConfigured && (
            <div className="alert alert--warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</div>
          )}
          <form onSubmit={onAdminSubmit} noValidate autoComplete="on">
            {adminMode === 'email' ? (
              <>
                <div className="auth-field">
                  <label htmlFor="native-login-email">Email address</label>
                  <div className={`auth-field__control${fieldErrors.email ? ' is-invalid' : ''}`}>
                    <Mail size={16} aria-hidden />
                    <input
                      id="native-login-email"
                      type="email"
                      autoComplete="username"
                      name="atd-admin-email"
                      placeholder="you@company.com"
                      value={email}
                      aria-invalid={fieldErrors.email ? true : undefined}
                      onChange={e => {
                        setEmail(e.target.value)
                        if (fieldErrors.email) setFieldErrors(f => ({ ...f, email: undefined }))
                      }}
                    />
                  </div>
                  {fieldErrors.email && <p className="field-error" role="alert">{fieldErrors.email}</p>}
                </div>
                <div className="auth-field">
                  <label htmlFor="native-login-password">Password</label>
                  <div className={`auth-field__control${fieldErrors.password ? ' is-invalid' : ''}`}>
                    <Lock size={16} aria-hidden />
                    <input
                      id="native-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      name="atd-admin-password"
                      placeholder="Your password"
                      value={password}
                      aria-invalid={fieldErrors.password ? true : undefined}
                      onChange={e => {
                        setPassword(e.target.value)
                        if (fieldErrors.password) setFieldErrors(f => ({ ...f, password: undefined }))
                      }}
                    />
                    <button
                      type="button"
                      className="auth-field__toggle"
                      onClick={() => setShowPassword(v => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {fieldErrors.password && <p className="field-error" role="alert">{fieldErrors.password}</p>}
                </div>
                <p style={{ textAlign: 'right', margin: '4px 0 12px' }}>
                  <Link to="/auth/forgot-password" style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--green-primary)' }}>
                    Forgot password?
                  </Link>
                </p>
              </>
            ) : (
              <>
                <div className="auth-field">
                  <label htmlFor="native-login-phone">Mobile number</label>
                  <div className="auth-field__control">
                    <span aria-hidden>+91</span>
                    <input
                      id="native-login-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="10-digit number"
                      value={phone}
                      disabled={phoneStep === 'otp'}
                      onChange={e => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                {phoneStep === 'otp' && (
                  <div className="auth-field">
                    <label htmlFor="native-login-otp">Verification code</label>
                    <div className="auth-field__control">
                      <input
                        id="native-login-otp"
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

            <button type="submit" className={`auth-btn auth-btn--primary${busy ? ' is-loading' : ''}`} disabled={busy || googleBusy}>
              {busy && <Spinner size={16} />}
              {adminMode === 'phone'
                ? (phoneStep === 'otp' ? 'Verify & continue' : 'Send code')
                : 'Sign in'}
            </button>
          </form>

          {adminMode === 'email' && showGoogle && (
            <>
              <div className="auth-divider">or</div>
              <button type="button" className="auth-oauth" disabled={googleBusy || busy} onClick={onGoogle}>
                {googleBusy ? <Spinner size={16} /> : <GoogleMark />}
                {googleBusy ? 'Signing in…' : 'Continue with Google'}
              </button>
            </>
          )}

          {adminMode === 'email' && showPhone && (
            <button
              type="button"
              className="auth-btn auth-btn--ghost"
              onClick={() => { setAdminMode('phone'); setPhoneStep('number'); setError(''); setInfo('') }}
            >
              Login with OTP
            </button>
          )}

          {adminMode === 'phone' && (
            <button
              type="button"
              className="auth-btn auth-btn--ghost"
              onClick={() => { setAdminMode('email'); setError(''); setInfo('') }}
            >
              Sign in with email instead
            </button>
          )}
        </>
      ) : (
        <form onSubmit={onEmployeeSubmit} noValidate autoComplete="off">
          <div className="auth-field">
            <label htmlFor="native-emp-code">Employee code</label>
            <div className={`auth-field__control${empErrors.code ? ' is-invalid' : ''}`}>
              <UserRound size={16} aria-hidden />
              <input
                id="native-emp-code"
                type="text"
                autoComplete="off"
                name="atd-employee-code"
                data-lpignore="true"
                data-1p-ignore
                placeholder="EMP001"
                value={empCode}
                onChange={e => { setEmpCode(e.target.value); if (empErrors.code) setEmpErrors(f => ({ ...f, code: undefined })) }}
              />
            </div>
            {empErrors.code && <p className="field-error" role="alert">{empErrors.code}</p>}
          </div>
          <div className="auth-field">
            <label htmlFor="native-emp-pin">PIN</label>
            <div className={`auth-field__control${empErrors.pin ? ' is-invalid' : ''}`}>
              <Lock size={16} aria-hidden />
              <input
                id="native-emp-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                name="atd-employee-pin"
                data-lpignore="true"
                data-1p-ignore
                maxLength={6}
                placeholder="4–6 digits"
                value={pin}
                onChange={e => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                  if (empErrors.pin) setEmpErrors(f => ({ ...f, pin: undefined }))
                }}
              />
              <button type="button" className="auth-field__toggle" onClick={() => setShowPin(v => !v)} aria-label={showPin ? 'Hide PIN' : 'Show PIN'}>
                {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {empErrors.pin && <p className="field-error" role="alert">{empErrors.pin}</p>}
          </div>
          {error && <div className="alert alert--danger">{error}</div>}
          <button type="submit" className={`auth-btn auth-btn--primary${busy ? ' is-loading' : ''}`} disabled={busy}>
            {busy && <Spinner size={16} />}
            Login
          </button>
        </form>
      )}
    </AuthScreenShell>
  )
}