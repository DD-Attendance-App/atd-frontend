import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Spinner } from '../ui'
import {
  firstLoginFieldError,
  validateAdminEmailLogin,
  validateEmployeeCode,
  type LoginFieldErrors,
} from '../../lib/login-validation'

type Props = {
  busy: boolean
  serverError: string
  info?: string
  onSubmit: (email: string, password: string) => void | Promise<void>
  forgotLink?: ReactNode
  submitLabel?: string
  className?: string
  useGateButton?: boolean
}

function looksLikeEmployeeCredentialInEmail(value: string): boolean {
  const t = value.trim()
  if (!t || t.includes('@')) return false
  if (/^EMP\d+/i.test(t)) return true
  return validateEmployeeCode(t) === undefined
}

/**
 * Admin email/password login — isolated from employee PIN fields on the same URL.
 */
export function AdminEmailLoginForm({
  busy,
  serverError,
  info,
  onSubmit,
  forgotLink,
  submitLabel = 'Sign in',
  className = '',
  useGateButton = false,
}: Props) {
  const formId = useId()
  const emailId = `${formId}-email`
  const passwordId = `${formId}-password`
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})
  const [fieldsReadOnly, setFieldsReadOnly] = useState(true)

  useEffect(() => {
    const t = window.setTimeout(() => {
      const emailEl = emailRef.current
      const passEl = passwordRef.current
      const dirtyEmail = emailEl?.value ?? email
      const dirtyPass = passEl?.value ?? password
      if (looksLikeEmployeeCredentialInEmail(dirtyEmail)) {
        if (emailEl) emailEl.value = ''
        if (passEl) passEl.value = ''
        setEmail('')
        setPassword('')
      } else if (emailEl?.value && emailEl.value !== email && emailEl.value.includes('@')) {
        setEmail(emailEl.value)
      }
      const pinLike = dirtyPass && /^\d{4,6}$/.test(dirtyPass)
      if (pinLike && (looksLikeEmployeeCredentialInEmail(dirtyEmail || email) || !email.includes('@'))) {
        if (passEl) passEl.value = ''
        setPassword('')
      }
    }, 150)
    return () => window.clearTimeout(t)
  }, [email, password])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    const v = validateAdminEmailLogin(email, password)
    if (firstLoginFieldError(v)) {
      setFieldErrors(v)
      return
    }
    if (busy) return
    await onSubmit(email.trim(), password)
  }

  const btnClass = useGateButton ? `auth-gate__btn${busy ? ' is-loading' : ''}` : `auth-btn auth-btn--primary${busy ? ' is-loading' : ''}`
  const fieldWrap = useGateButton ? 'field' : 'auth-field'
  const controlWrap = useGateButton ? 'auth-gate__field' : 'auth-field__control'
  const toggleClass = useGateButton ? 'auth-gate__field-toggle' : 'auth-field__toggle'

  return (
    <form
      id={`${formId}-admin-email`}
      className={`admin-email-login-form${className ? ` ${className}` : ''}${useGateButton ? ' auth-gate__form' : ''}`}
      onSubmit={handleSubmit}
      noValidate
      autoComplete="on"
      style={{ position: 'relative' }}
    >
      <div className="employee-login-form__decoy" aria-hidden>
        <input type="text" name="atd-employee-code" tabIndex={-1} autoComplete="off" readOnly />
        <input type="password" name="atd-employee-pin" tabIndex={-1} autoComplete="off" readOnly />
      </div>

      <div className={fieldWrap}>
        <label htmlFor={emailId}>{useGateButton ? <>Email address</> : 'Email address'}</label>
        <div className={`${controlWrap}${fieldErrors.email ? ' is-invalid' : ''}${useGateButton ? '' : ''}`}>
          <Mail size={16} aria-hidden className={useGateButton ? 'auth-gate__field-icon' : undefined} />
          <input
            ref={emailRef}
            id={emailId}
            type="email"
            name="atd-admin-email"
            autoComplete="username"
            inputMode="email"
            readOnly={fieldsReadOnly}
            placeholder={useGateButton ? 'Enter your email' : 'you@company.com'}
            value={email}
            aria-invalid={fieldErrors.email ? true : undefined}
            onFocus={() => setFieldsReadOnly(false)}
            onChange={e => {
              const next = e.target.value
              setEmail(next)
              if (fieldErrors.email) setFieldErrors(f => ({ ...f, email: undefined }))
              if (looksLikeEmployeeCredentialInEmail(next)) {
                setEmail('')
                setPassword('')
                setFieldErrors({ email: 'Use your admin email address, not an employee code' })
              }
            }}
            style={useGateButton ? { paddingLeft: 36 } : undefined}
          />
        </div>
        {fieldErrors.email && <p className="field-error" role="alert">{fieldErrors.email}</p>}
      </div>

      <div className={fieldWrap}>
        <label htmlFor={passwordId}>Password</label>
        <div className={`${controlWrap}${fieldErrors.password ? ' is-invalid' : ''}`}>
          <Lock size={16} aria-hidden className={useGateButton ? 'auth-gate__field-icon' : undefined} />
          <input
            ref={passwordRef}
            id={passwordId}
            type={showPassword ? 'text' : 'password'}
            name="atd-admin-password"
            autoComplete="current-password"
            readOnly={fieldsReadOnly}
            placeholder={useGateButton ? 'Enter your password' : 'Your password'}
            value={password}
            aria-invalid={fieldErrors.password ? true : undefined}
            onFocus={() => setFieldsReadOnly(false)}
            onChange={e => {
              setPassword(e.target.value)
              if (fieldErrors.password) setFieldErrors(f => ({ ...f, password: undefined }))
            }}
            style={useGateButton ? { paddingLeft: 36 } : undefined}
          />
          <button
            type="button"
            className={toggleClass}
            onClick={() => setShowPassword(v => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {fieldErrors.password && <p className="field-error" role="alert">{fieldErrors.password}</p>}
      </div>

      {forgotLink}

      {info && <div className="alert alert--ok">{info}</div>}
      {serverError && <div className="alert alert--danger">{serverError}</div>}

      <button type="submit" className={btnClass} disabled={busy}>
        {busy && <Spinner size={16} />}
        {submitLabel}
      </button>
    </form>
  )
}