import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { CalendarCheck, Eye, EyeOff, Lock, ShieldCheck, Smartphone, UserRound } from 'lucide-react'
import { isNativeApp } from '../lib/platform'
import { useAuth } from '../auth/AuthContext'
import { Spinner } from '../components/ui'
import { useTheme } from '../hooks/useTheme'
import { supabaseConfigured } from '../lib/supabase'

type Tab = 'admin' | 'employee'

export function LoginPage() {
  const { loading, admin, employee, loginAdmin, loginEmployee } = useAuth()
  const { theme, setTheme, resolved } = useTheme()
  const [tab, setTab] = useState<Tab>('admin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [empCode, setEmpCode] = useState('')
  const [pin, setPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [error, setError] = useState('')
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

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (tab === 'admin') await loginAdmin(email.trim(), password)
      else await loginEmployee(empCode.trim(), pin)
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Login failed'
      if (/invalid login|invalid credentials/i.test(raw)) {
        setError(tab === 'admin'
          ? 'Invalid email or password. Accounts are created only by your organization admin.'
          : 'Invalid code or PIN. Ask your admin if you were added as an employee.')
      } else {
        setError(raw)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-v2">
      <div className="login-v2__aurora" aria-hidden />
      <div className="login-v2__grain" aria-hidden />

      <div className="login-v2__frame">
        <header className="login-v2__brand">
          <div className="login-v2__logo">
            <CalendarCheck size={26} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="login-v2__name">Attivro</h1>
            <p className="login-v2__tag">Attendance · salary · expenses for every warehouse</p>
          </div>
        </header>

        <div className="login-v2__card">
          <div className="login-v2__tabs" role="tablist" aria-label="Sign in as">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'admin'}
              className={`login-v2__tab${tab === 'admin' ? ' is-active' : ''}`}
              onClick={() => { setTab('admin'); setError('') }}
            >
              <Lock size={16} />
              Admin
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'employee'}
              className={`login-v2__tab${tab === 'employee' ? ' is-active' : ''}`}
              onClick={() => { setTab('employee'); setError('') }}
            >
              <UserRound size={16} />
              Employee
            </button>
          </div>

          <div className="login-v2__invite">
            <ShieldCheck size={16} />
            <span>
              {tab === 'admin'
                ? 'Invite-only access. Your admin creates team logins — no public sign-up.'
                : 'Use the employee code & PIN your admin set when you were added.'}
            </span>
          </div>

          <form onSubmit={onSubmit} className="login-v2__form">
            {tab === 'admin' ? (
              <>
                {!supabaseConfigured && (
                  <div className="alert alert--warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</div>
                )}
                <div className="field">
                  <label htmlFor="login-email">Work email</label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    required
                    placeholder="you@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="login-password">Password</label>
                  <div className="login-secret">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="login-secret__toggle"
                      onClick={() => setShowPassword(v => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="login-emp">Employee code</label>
                  <input
                    id="login-emp"
                    required
                    placeholder="EMP001"
                    autoComplete="username"
                    value={empCode}
                    onChange={e => setEmpCode(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="login-pin">PIN</label>
                  <div className="login-secret">
                    <input
                      id="login-pin"
                      type={showPin ? 'text' : 'password'}
                      required
                      inputMode="numeric"
                      maxLength={6}
                      autoComplete="current-password"
                      placeholder="4–6 digits"
                      value={pin}
                      onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                    <button
                      type="button"
                      className="login-secret__toggle"
                      onClick={() => setShowPin(v => !v)}
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {error && <div className="alert alert--danger">{error}</div>}

            <button
              type="submit"
              className={`btn btn--primary login-v2__submit${busy ? ' is-loading' : ''}`}
              disabled={busy || loading}
            >
              {busy && <Spinner size={16} />}
              {busy ? 'Signing in…' : 'Sign in securely'}
            </button>
          </form>

          {!isNativeApp() && (
            <Link to="/download" className="login-v2__apk">
              <Smartphone size={16} />
              Install Android app
            </Link>
          )}

          <div className="login-v2__theme">
            <span>Theme · {resolved}</span>
            <div role="group" aria-label="Theme">
              {(['light', 'dark', 'system'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  className={`login-v2__theme-btn${theme === t ? ' is-on' : ''}`}
                  onClick={() => setTheme(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="login-v2__legal">Authorized staff only · activity may be audited per company policy</p>
      </div>
    </div>
  )
}