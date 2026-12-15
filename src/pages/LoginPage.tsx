import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { CalendarCheck, Eye, EyeOff, Lock, Smartphone, UserRound } from 'lucide-react'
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
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-page__glow" aria-hidden />
      <div className="login-page__grid" aria-hidden />

      <div className="login-shell">
        <aside className="login-brand" aria-hidden={false}>
          <div className="login-brand__mark">
            <CalendarCheck size={28} strokeWidth={2.2} />
          </div>
          <div className="login-brand__name">Attivro</div>
          <p className="login-brand__tag">
            Multi-warehouse attendance, salary & field expenses — one place for every site.
          </p>
          <ul className="login-brand__points">
            <li>Day-wise marking & Excel reports</li>
            <li>Warehouse-scoped admins & managers</li>
            <li>Employee PIN portal</li>
          </ul>
        </aside>

        <div className="panel login-card">
          <div className="login-card__hero">
            <div className="login-card__icon desktop-hide">
              <CalendarCheck size={22} />
            </div>
            <div className="login-card__eyebrow">Welcome back</div>
            <h1 className="login-card__title">Sign in</h1>
            <p className="login-card__sub">
              {tab === 'admin' ? 'Admin email & password' : 'Employee code & PIN'}
            </p>
          </div>

          <div className="login-tabs" role="tablist" aria-label="Sign in as">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'admin'}
              onClick={() => { setTab('admin'); setError('') }}
              className={`login-tabs__btn${tab === 'admin' ? ' is-active' : ''}`}
            >
              <Lock size={15} />
              Admin
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'employee'}
              onClick={() => { setTab('employee'); setError('') }}
              className={`login-tabs__btn${tab === 'employee' ? ' is-active' : ''}`}
            >
              <UserRound size={15} />
              Employee
            </button>
          </div>

          <form onSubmit={onSubmit} className="login-form">
            {tab === 'admin' ? (
              <>
                {!supabaseConfigured && (
                  <div className="alert alert--warn">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</div>
                )}
                <div className="field">
                  <label htmlFor="login-email">Email</label>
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
              className={`btn btn--primary login-submit${busy ? ' is-loading' : ''}`}
              disabled={busy || loading}
            >
              {busy && <Spinner size={16} />}
              {busy ? 'Signing in…' : 'Continue'}
            </button>
          </form>

          {!isNativeApp() && (
            <Link to="/download" className="login-android-pill">
              <Smartphone size={16} />
              Get the Android app
            </Link>
          )}

          <div className="login-theme-row">
            <span className="login-theme-row__hint">Theme · {resolved}</span>
            <div className="login-theme-row__btns" role="group" aria-label="Theme">
              {(['light', 'dark', 'system'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  className={`login-theme-chip${theme === t ? ' is-on' : ''}`}
                  onClick={() => setTheme(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
