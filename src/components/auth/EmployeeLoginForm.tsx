import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, UserRound } from 'lucide-react'
import { Spinner } from '../ui'
import { isNativeApp } from '../../lib/platform'
import { sanitizeEmployeePinDigits, validateEmployeeCode, validateEmployeePin } from '../../lib/login-validation'

type Props = {
  busy: boolean
  error: string
  onSubmit: (code: string, pin: string) => void | Promise<void>
}

/**
 * Isolated employee PIN login fields — separate autocomplete identity from admin email login.
 */
export function EmployeeLoginForm({ busy, error, onSubmit }: Props) {
  const formId = useId()
  const codeId = `${formId}-code`
  const pinId = `${formId}-pin`
  const codeRef = useRef<HTMLInputElement>(null)
  const pinRef = useRef<HTMLInputElement>(null)
  const native = isNativeApp()
  const [empCode, setEmpCode] = useState('')
  const [pin, setPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [codeError, setCodeError] = useState<string | undefined>()
  const [pinError, setPinError] = useState<string | undefined>()
  const [codeReadOnly, setCodeReadOnly] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => {
      const el = codeRef.current
      const polluted = Boolean(
        el?.value && (el.value.includes('@') || validateEmployeeCode(el.value)),
      )
      if (polluted) {
        if (el) el.value = ''
        setEmpCode('')
        setPin('')
      }
    }, 150)
    return () => window.clearTimeout(t)
  }, [])

  function sanitizeCode(next: string) {
    setEmpCode(next)
    if (next.includes('@')) setCodeError('Employee code cannot be an email address')
    else if (codeError) setCodeError(undefined)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const livePin = sanitizeEmployeePinDigits(pinRef.current?.value ?? pin)
    if (livePin !== pin) setPin(livePin)
    const ce = validateEmployeeCode(empCode)
    const pe = validateEmployeePin(livePin)
    setCodeError(ce)
    setPinError(pe)
    if (ce || pe || busy) return
    await onSubmit(empCode.trim(), livePin)
  }

  return (
    <form
      id={`${formId}-form`}
      onSubmit={handleSubmit}
      noValidate
      autoComplete="off"
      className="employee-login-form"
      style={{ position: 'relative' }}
    >
      {/* Absorb browser password-manager autofill aimed at this page URL */}
      <div className="employee-login-form__decoy" aria-hidden>
        <input type="text" name="atd-admin-email" tabIndex={-1} autoComplete="username" readOnly />
        <input type="password" name="atd-admin-password" tabIndex={-1} autoComplete="current-password" readOnly />
        <input type="text" name="username" tabIndex={-1} autoComplete="username" readOnly />
        <input type="password" name="password" tabIndex={-1} autoComplete="current-password" readOnly />
      </div>

      <div className="auth-field">
        <label htmlFor={codeId}>Employee code</label>
        <div className={`auth-field__control${codeError ? ' is-invalid' : ''}`}>
          <UserRound size={16} aria-hidden />
          <input
            ref={codeRef}
            id={codeId}
            type="text"
            name="atd-employee-code"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore
            readOnly={codeReadOnly}
            placeholder="EMP001"
            value={empCode}
            onFocus={() => setCodeReadOnly(false)}
            onChange={e => sanitizeCode(e.target.value)}
          />
        </div>
        {codeError && <p className="field-error" role="alert">{codeError}</p>}
      </div>

      <div className="auth-field">
        <label htmlFor={pinId}>PIN</label>
        <div className={`auth-field__control${pinError ? ' is-invalid' : ''}`}>
          <Lock size={16} aria-hidden />
          <input
            ref={pinRef}
            id={pinId}
            className="pin-digits"
            data-masked={showPin ? 'false' : 'true'}
            type={native ? 'tel' : showPin ? 'text' : 'password'}
            name="atd-employee-pin"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore
            maxLength={6}
            placeholder="4–6 digits"
            value={pin}
            onInput={e => {
              const next = sanitizeEmployeePinDigits((e.target as HTMLInputElement).value)
              setPin(next)
              if (pinError) setPinError(undefined)
            }}
            onChange={e => {
              const next = sanitizeEmployeePinDigits(e.target.value)
              setPin(next)
              if (pinError) setPinError(undefined)
            }}
          />
          <button
            type="button"
            className="auth-field__toggle"
            onClick={() => setShowPin(v => !v)}
            aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
          >
            {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {pinError && <p className="field-error" role="alert">{pinError}</p>}
      </div>

      {error && <div className="alert alert--danger">{error}</div>}
      <button type="submit" className={`auth-btn auth-btn--primary${busy ? ' is-loading' : ''}`} disabled={busy}>
        {busy && <Spinner size={16} />}
        Login
      </button>
    </form>
  )
}