import type { ReactNode } from 'react'
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { GoogleSignInMark } from '../../../components/GoogleSignInMark'
import { MobileAuthBrand, MobileAuthShell } from '../../../components/MobileShell'
import { M3Div, M3Muted } from '../../../components/ui-helpers'

export const V3_PROTO_LABEL = 'Prototype V3 (dev only)'

type LoginProps = {
  filled?: boolean
  activeTab?: 'admin' | 'employee'
  showValidation?: boolean
  keyboardOpen?: boolean
}

export function V3Login({ filled = true, activeTab = 'admin', showValidation = false, keyboardOpen }: LoginProps) {
  return (
    <MobileAuthShell>
      <MobileAuthBrand compact={keyboardOpen} />
      <h1 className="m3-screen-h1">Welcome back</h1>
      <M3Muted style={{ marginBottom: 16 }}>Sign in with your workspace email.</M3Muted>
      <div className="m3-segment" role="tablist" aria-label="Sign-in role">
        <button type="button" className={activeTab === 'admin' ? 'is-active' : ''} role="tab" aria-selected={activeTab === 'admin'}>
          Administrator
        </button>
        <button type="button" className={activeTab === 'employee' ? 'is-active' : ''} role="tab" aria-selected={activeTab === 'employee'}>
          Employee
        </button>
      </div>
      <LoginFields filled={filled} showValidation={showValidation} />
      <button type="button" className="m3-btn m3-btn--ghost">Forgot password?</button>
      <button type="button" className="m3-btn m3-btn--primary">Sign in</button>
      <p className="m3-auth-or">or</p>
      <button type="button" className="m3-btn m3-btn--google"><GoogleSignInMark /> Continue with Google</button>
      {!keyboardOpen && (
        <p className="m3-auth-footer">
          {activeTab === 'admin' ? (
            <>New company? <span className="m3-link">Create administrator account</span></>
          ) : (
            <>Need access? <span className="m3-link">Ask your company admin</span></>
          )}
        </p>
      )}
    </MobileAuthShell>
  )
}

function LoginFields({ filled, showValidation }: { filled: boolean; showValidation: boolean }) {
  return (
    <>
      <AuthField
        id="email"
        label="Email address"
        icon={Mail}
        type="email"
        value={filled ? (showValidation ? 'not-an-email' : 'admin@example.com') : ''}
        error={showValidation ? 'Enter a valid email address' : undefined}
      />
      <AuthField
        id="password"
        label="Password"
        icon={Lock}
        type="password"
        value={filled ? '••••••••' : ''}
        trailing={<Eye size={18} />}
      />
    </>
  )
}

function AuthField(props: {
  id: string
  label: string
  icon: typeof Mail
  type?: string
  value?: string
  error?: string
  trailing?: ReactNode
}) {
  const Icon = props.icon
  return (
    <div className="m3-field">
      <label htmlFor={props.id}>{props.label}</label>
      <div className={`m3-input-row${props.error ? ' is-error' : ''}`}>
        <Icon size={18} color="var(--m3-text-muted)" aria-hidden />
        <input id={props.id} type={props.type ?? 'text'} defaultValue={props.value} autoComplete={props.id} />
        {props.trailing && (
          <button type="button" className="m3-icon-btn" style={{ width: 44, height: 44 }} aria-label="Toggle password">
            {props.trailing}
          </button>
        )}
      </div>
      {props.error && <p className="m3-field-hint m3-field-hint--error">{props.error}</p>}
    </div>
  )
}

export function V3Register({ employeeTab = false, mismatch = false }: { employeeTab?: boolean; mismatch?: boolean }) {
  return (
    <MobileAuthShell>
      <MobileAuthBrand />
      <h1 className="m3-screen-h1">Create account</h1>
      <M3Muted style={{ marginBottom: 16 }}>Administrator registration starts a new workspace.</M3Muted>
      <div className="m3-segment">
        <button type="button" className={employeeTab ? '' : 'is-active'}>Administrator</button>
        <button type="button" className={employeeTab ? 'is-active' : ''}>Employee</button>
      </div>
      {employeeTab && (
        <M3Div className="m3-surface-card" style={{ marginBottom: 12, borderColor: 'var(--m3-warn)' }}>
          <M3Muted style={{ color: 'var(--m3-warn)' }}>
            Employees are invited by an administrator. Use your invite link or sign in after your admin creates your account.
          </M3Muted>
        </M3Div>
      )}
      {!employeeTab && ['Full name', 'Email', 'Password', 'Confirm password'].map((label, i) => (
        <div key={label} className="m3-field">
          <label>{label}</label>
          <div className={`m3-input-row${mismatch && i === 3 ? ' is-error' : ''}`}>
            {i === 0 ? <User size={18} /> : <Lock size={18} />}
            <input type={i >= 2 ? 'password' : 'text'} defaultValue={i === 1 ? 'admin@example.com' : ''} />
            {i >= 2 && <button type="button" className="m3-icon-btn" style={{ width: 44, height: 44 }} aria-label="Show"><EyeOff size={18} /></button>}
          </div>
          {i === 2 && <p className="m3-field-hint">At least 8 characters with letters and numbers.</p>}
          {mismatch && i === 3 && <p className="m3-field-hint m3-field-hint--error">Passwords do not match</p>}
        </div>
      ))}
      <button type="button" className="m3-btn m3-btn--primary" disabled={employeeTab}>Create account</button>
      <p className="m3-auth-or">or</p>
      <button type="button" className="m3-btn m3-btn--google"><GoogleSignInMark /> Continue with Google</button>
      <p className="m3-auth-footer">Already registered? <span className="m3-link">Sign in</span></p>
    </MobileAuthShell>
  )
}

export function V3ForgotPassword({ sent = false }: { sent?: boolean }) {
  return (
    <MobileAuthShell>
      <MobileAuthBrand compact />
      <h1 className="m3-screen-h1">Forgot password</h1>
      <M3Muted style={{ marginBottom: 16 }}>
        {sent ? 'Check your inbox for a reset link.' : 'We will email a secure reset link if the address is registered.'}
      </M3Muted>
      {!sent && (
        <AuthField id="fp-email" label="Email address" icon={Mail} type="email" value="admin@example.com" />
      )}
      <button type="button" className="m3-btn m3-btn--primary">{sent ? 'Open email app' : 'Send reset link'}</button>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 8 }}>Back to sign in</button>
    </MobileAuthShell>
  )
}

export function V3ResetPassword() {
  return (
    <MobileAuthShell>
      <MobileAuthBrand compact />
      <h1 className="m3-screen-h1">Set new password</h1>
      <M3Muted style={{ marginBottom: 16 }}>Choose a strong password for your account.</M3Muted>
      {['New password', 'Confirm password'].map(label => (
        <div key={label} className="m3-field">
          <label>{label}</label>
          <div className="m3-input-row">
            <Lock size={18} />
            <input type="password" />
          </div>
        </div>
      ))}
      <p className="m3-field-hint m3-field-hint--ok">Meets minimum requirements</p>
      <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 12 }}>Update password</button>
    </MobileAuthShell>
  )
}

export function V3Onboarding() {
  return (
    <MobileAuthShell>
      <MobileAuthBrand />
      <h1 className="m3-screen-h1">Set up workspace</h1>
      <M3Muted style={{ marginBottom: 16 }}>Name your company and first site to continue.</M3Muted>
      {['Company name', 'First site / warehouse name'].map(label => (
        <div key={label} className="m3-field">
          <label>{label}</label>
          <div className="m3-input-row"><input placeholder={label} /></div>
        </div>
      ))}
      <button type="button" className="m3-btn m3-btn--primary">Continue to dashboard</button>
    </MobileAuthShell>
  )
}