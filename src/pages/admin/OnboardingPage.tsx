import { Navigate } from 'react-router-dom'
import { Building2, CheckCircle2, LogOut, Sparkles } from 'lucide-react'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { Spinner } from '../../components/ui'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { useAdminOnboarding } from './onboarding/useAdminOnboarding'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { OnboardingMobileContent } from '../../mobile/app/admin/OnboardingMobileContent'

export function OnboardingPage() {
  return <NativePageSwitch mobile={OnboardingMobileContent} desktop={OnboardingPageDesktop} />
}

function OnboardingPageDesktop() {
  const o = useAdminOnboarding()

  useModalNativeBack(true, () => {
    void o.onLogoutConfirm()
  })

  if (o.loading) return null
  if (o.hasWorkspace) return <Navigate to="/admin" replace />

  return (
    <AuthScreenShell
      title={`Welcome, ${o.displayName}`}
      subtitle="Create your company workspace. Only you and people you invite will see this data."
      footer={
        <button type="button" className="linkish" onClick={() => void o.onLogoutConfirm()}>
          <LogOut size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          Sign out
        </button>
      }
    >
      <ul className="auth-onboard-checklist">
        <li><CheckCircle2 size={16} color="var(--green-primary)" /> Isolated company · attendance types provisioned</li>
        <li><CheckCircle2 size={16} color="var(--green-primary)" /> Weekly offs &amp; holiday calendar ready</li>
        <li><CheckCircle2 size={16} color="var(--green-primary)" /> You are the owner · add managers later</li>
      </ul>

      <form onSubmit={o.onSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="ob-company">Company name</label>
          <div className={`auth-field__control${o.fieldErrors.company ? ' is-invalid' : ''}`}>
            <Building2 size={16} aria-hidden />
            <input
              id="ob-company"
              autoFocus
              placeholder="e.g. Acme Logistics"
              value={o.company}
              onChange={e => {
                o.setCompany(e.target.value)
                if (o.fieldErrors.company) o.setFieldErrors(f => ({ ...f, company: '' }))
              }}
              autoComplete="organization"
            />
          </div>
          {o.fieldErrors.company && <p className="field-error" role="alert">{o.fieldErrors.company}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="ob-site">First site</label>
          <p className="text-muted" style={{ fontSize: '0.75rem', margin: '0 0 6px' }}>
            A location such as a warehouse or head office. You can add more sites later.
          </p>
          <div className={`auth-field__control${o.fieldErrors.site ? ' is-invalid' : ''}`}>
            <Sparkles size={16} aria-hidden />
            <input
              id="ob-site"
              value={o.siteName}
              onChange={e => { o.setSiteName(e.target.value) }}
              placeholder="e.g. Head Office"
            />
          </div>
          {o.fieldErrors.site && <p className="field-error" role="alert">{o.fieldErrors.site}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="ob-code">Site code</label>
          <p className="text-muted" style={{ fontSize: '0.75rem', margin: '0 0 6px' }}>
            Short ID unique within your company (letters and numbers).
          </p>
          <div className={`auth-field__control${o.fieldErrors.code ? ' is-invalid' : ''}`}>
            <input
              id="ob-code"
              value={o.code}
              onChange={e => { o.setCode(e.target.value.toUpperCase()) }}
              placeholder="HQ or WH1"
              maxLength={12}
            />
          </div>
          {o.fieldErrors.code && <p className="field-error" role="alert">{o.fieldErrors.code}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="ob-wo">Default weekly off</label>
          <select id="ob-wo" value={o.weeklyOff} onChange={e => o.setWeeklyOff(Number(e.target.value))}>
            {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((label, i) => (
              <option key={label} value={i}>{label}</option>
            ))}
          </select>
        </div>
        <div className="auth-field">
          <label htmlFor="ob-days">Salary working days (divisor)</label>
          <input
            id="ob-days"
            type="number"
            min={1}
            max={31}
            value={o.workingDays}
            onChange={e => o.setWorkingDays(Number(e.target.value) || 26)}
          />
        </div>
        <label className="auth-field" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={o.seedHolidays} onChange={e => o.setSeedHolidays(e.target.checked)} />
          Seed India national holidays
        </label>
        <label className="auth-field" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={o.selfAttendance} onChange={e => o.setSelfAttendance(e.target.checked)} />
          Enable employee self-attendance (approval required)
        </label>
        <label className="auth-field" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="checkbox" checked={o.checkIn} onChange={e => o.setCheckIn(e.target.checked)} />
          Enable check-in / check-out
        </label>

        {o.error && <div className="alert alert--danger">{o.error}</div>}

        <button
          type="submit"
          className={`auth-btn auth-btn--primary${o.createMut.isPending ? ' is-loading' : ''}`}
          disabled={o.createMut.isPending}
        >
          {o.createMut.isPending && <Spinner size={16} />}
          Create workspace
        </button>
      </form>
    </AuthScreenShell>
  )
}