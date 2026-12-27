import { Navigate } from 'react-router-dom'
import { Building2, CalendarCheck, CheckCircle2, LogOut, Sparkles } from 'lucide-react'
import { Spinner } from '../../components/ui'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { useAdminOnboarding } from './onboarding/useAdminOnboarding'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { OnboardingMobileContent } from '../../mobile/app/admin/OnboardingMobileContent'
import '../../styles/web-onboarding.css'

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
    <div className="web-onboard" data-testid="web-onboarding">
      <div className="web-onboard__shell">
        <aside className="web-onboard__aside">
          <header className="web-onboard__brand">
            <div className="web-onboard__logo" aria-hidden>
              <CalendarCheck size={22} />
            </div>
            <p className="web-onboard__app-name">Attivro</p>
          </header>

          <div className="web-onboard__intro">
            <h1>Welcome, {o.displayName}</h1>
            <p>Create your company workspace. Only you and people you invite will see this data.</p>
          </div>

          <ul className="web-onboard__checklist">
            <li>
              <CheckCircle2 size={16} aria-hidden />
              Isolated company · attendance types provisioned
            </li>
            <li>
              <CheckCircle2 size={16} aria-hidden />
              Weekly offs &amp; holiday calendar ready
            </li>
            <li>
              <CheckCircle2 size={16} aria-hidden />
              You are the owner · add managers later
            </li>
          </ul>
        </aside>

        <div className="web-onboard__card">
          <form className="web-onboard__form" onSubmit={o.onSubmit} noValidate>
            <div className="web-onboard__field">
              <label htmlFor="ob-company">Company name</label>
              <div className={`web-onboard__control${o.fieldErrors.company ? ' is-invalid' : ''}`}>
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

            <div className="web-onboard__row">
              <div className="web-onboard__field">
                <label htmlFor="ob-site">First site</label>
                <p className="web-onboard__hint">Warehouse or head office — add more later.</p>
                <div className={`web-onboard__control${o.fieldErrors.site ? ' is-invalid' : ''}`}>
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
              <div className="web-onboard__field">
                <label htmlFor="ob-code">Site code</label>
                <p className="web-onboard__hint">Short ID (letters &amp; numbers).</p>
                <div className={`web-onboard__control${o.fieldErrors.code ? ' is-invalid' : ''}`}>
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
            </div>

            <div className="web-onboard__row">
              <div className="web-onboard__field">
                <label htmlFor="ob-wo">Default weekly off</label>
                <select id="ob-wo" value={o.weeklyOff} onChange={e => o.setWeeklyOff(Number(e.target.value))}>
                  {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((label, i) => (
                    <option key={label} value={i}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="web-onboard__field">
                <label htmlFor="ob-days">Salary working days</label>
                <input
                  id="ob-days"
                  type="number"
                  min={1}
                  max={31}
                  value={o.workingDays}
                  onChange={e => o.setWorkingDays(Number(e.target.value) || 26)}
                />
              </div>
            </div>

            <div className="web-onboard__checks">
              <label className="web-onboard__check">
                <input type="checkbox" checked={o.seedHolidays} onChange={e => o.setSeedHolidays(e.target.checked)} />
                <span>Seed India national holidays</span>
              </label>
              <label className="web-onboard__check">
                <input type="checkbox" checked={o.selfAttendance} onChange={e => o.setSelfAttendance(e.target.checked)} />
                <span>Enable employee self-attendance (approval required)</span>
              </label>
              <label className="web-onboard__check">
                <input type="checkbox" checked={o.checkIn} onChange={e => o.setCheckIn(e.target.checked)} />
                <span>Enable check-in / check-out</span>
              </label>
            </div>

            {o.error && <div className="alert alert--danger">{o.error}</div>}

            <button
              type="submit"
              className="web-onboard__submit"
              disabled={o.createMut.isPending}
            >
              {o.createMut.isPending && <Spinner size={16} />}
              Create workspace
            </button>
          </form>

          <footer className="web-onboard__foot">
            <button type="button" onClick={() => void o.onLogoutConfirm()}>
              <LogOut size={14} aria-hidden />
              Sign out
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
