import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { ApiError } from '../../lib/api'
import { humanizeApiError } from '../../lib/humanize-api-error'
import { useEmployeeLoginCompanyHint } from '../../lib/useEmployeeLoginCompanyHint'
import { AdminEmailLoginForm } from '../../components/auth/AdminEmailLoginForm'
import { AdminRegisterForm } from '../../components/auth/AdminRegisterForm'
import { EmployeeLoginForm } from '../../components/auth/EmployeeLoginForm'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { Spinner } from '../../components/ui'
import { useAuthCapabilities } from '../../lib/auth-capabilities'
import { authFeatures, normalizeIndiaPhone, registrationEnabled } from '../../lib/auth-redirect'
import { isDevNativeAuthPreview } from '../../lib/auth-layout'
import { supabaseConfigured } from '../../lib/supabase'
import { useResetGoogleRedirectState } from '../../hooks/useResetGoogleRedirectState'
import { isNativeMobileV3 } from '../../mobile/integration/useNativeMobileV3'
import { NativeMobileAppProvider } from '../../mobile/integration/NativeMobileAppProvider'
import { MobileAuthBrand, MobileAuthShell } from '../../mobile/components/MobileShell'
import '../../mobile/styles/m3-form-bridge.css'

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
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  useResetGoogleRedirectState(setGoogleBusy)
  const employeeCompanyHint = useEmployeeLoginCompanyHint()

  async function submitAdminEmail(email: string, password: string) {
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await loginAdmin(email, password)
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Failed'
      if (/invalid login|invalid credentials/i.test(raw)) {
        setError('Invalid email or password')
      } else {
        setError(humanizeApiError(raw))
      }
    } finally {
      setBusy(false)
    }
  }

  async function onAdminPhoneSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    if (busy) return
    setBusy(true)
    try {
      if (phoneStep === 'number') {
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
      } else {
        setError(raw)
      }
    } finally {
      setBusy(false)
    }
  }

  async function submitEmployeeLogin(code: string, pin: string) {
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await loginEmployee(code, pin)
    } catch (err) {
      const raw = err instanceof ApiError ? humanizeApiError(err.message) : err instanceof Error ? err.message : 'Login failed'
      setError(raw)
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

  const nativeV3 = isNativeMobileV3()

  const body = (
    <AuthScreenShell
      title={title}
      subtitle={subtitle}
      footer={footer}
      showBrand={!nativeV3}
      embedded={nativeV3}
      devPreviewBanner={
        isDevNativeAuthPreview()
          ? 'Dev preview: native login shell (session). Clear with ?nativeAuth=0 on the login URL.'
          : undefined
      }
    >
      {nativeV3 && <MobileAuthBrand />}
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
          }}
        >
          Employee
        </button>
      </nav>

      {portalTab === 'admin' && adminAccountTab === 'register' && regOpen ? (
        <AdminRegisterForm
          variant="screen"
          hideHeader
          compactSwitch
          onSwitchSignIn={() => setAdminAccountTab('signin')}
        />
      ) : portalTab === 'admin' ? (
        <>
          {!supabaseConfigured && (
            <div className="alert alert--warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</div>
          )}
          {adminMode === 'email' ? (
            <AdminEmailLoginForm
              key="admin-email-login-screen"
              busy={busy || googleBusy}
              serverError={error}
              info={info}
              onSubmit={submitAdminEmail}
              forgotLink={(
                <p style={{ textAlign: 'right', margin: '4px 0 12px' }}>
                  <Link to="/auth/forgot-password" style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--green-primary)' }}>
                    Forgot password?
                  </Link>
                </p>
              )}
            />
          ) : (
            <form onSubmit={onAdminPhoneSubmit} noValidate>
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
              {info && <div className="alert alert--ok">{info}</div>}
              {error && <div className="alert alert--danger">{error}</div>}
              <button type="submit" className={`auth-btn auth-btn--primary${busy ? ' is-loading' : ''}`} disabled={busy || googleBusy}>
                {busy && <Spinner size={16} />}
                {phoneStep === 'otp' ? 'Verify & continue' : 'Send code'}
              </button>
            </form>
          )}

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
        <>
          {employeeCompanyHint && (
            <div className="alert alert--info" role="status">
              Signing in for your company workspace. Use the link your administrator shared if login fails.
            </div>
          )}
          <EmployeeLoginForm
            key="employee-portal-login-screen"
            busy={busy}
            error={error}
            onSubmit={submitEmployeeLogin}
          />
        </>
      )}
    </AuthScreenShell>
  )

  if (isNativeMobileV3()) {
    return (
      <NativeMobileAppProvider>
        <MobileAuthShell mode="app">{body}</MobileAuthShell>
      </NativeMobileAppProvider>
    )
  }

  return body
}