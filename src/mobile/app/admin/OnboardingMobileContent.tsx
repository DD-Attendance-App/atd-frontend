import { Building2, LogOut } from 'lucide-react'
import { Spinner } from '../../../components/ui'
import { useAdminOnboarding } from '../../../pages/admin/onboarding/useAdminOnboarding'
import { useModalNativeBack } from '../../../hooks/useModalNativeBack'
import { NativeAuthV3Shell } from '../../integration/NativeAuthV3Shell'
import { M3Div, M3Muted } from '../../components/ui-helpers'
import { M3Switch } from '../../ui/M3Switch'
import { M3WeekdayStrip } from '../../ui/M3WeekdayStrip'
import { MobileAuthBrand } from '../../components/MobileShell'

function OnboardingMobileBody() {
  const o = useAdminOnboarding()
  useModalNativeBack(true, () => { void o.onLogoutConfirm() })

  if (o.loading) return null

  return (
    <>
      <MobileAuthBrand />
      <h1 className="m3-screen-h1" style={{ textAlign: 'center' }}>Set up your workspace</h1>
      <M3Muted style={{ marginBottom: 16, lineHeight: 1.45, textAlign: 'center' }}>
        Welcome, {o.displayName}. Only you and people you invite will see this data.
      </M3Muted>
      {o.error && <p className="m3-field-hint m3-field-hint--error" role="alert">{o.error}</p>}
      <form onSubmit={o.onSubmit} noValidate className="m3-form-stack">
        <div className="m3-field">
          <label htmlFor="onb-company">Company name</label>
          <div className="m3-input-row"><input id="onb-company" value={o.company} onChange={e => o.setCompany(e.target.value)} placeholder="Acme Logistics" autoComplete="organization" /></div>
          {o.fieldErrors.company && <p className="m3-field-hint m3-field-hint--error">{o.fieldErrors.company}</p>}
        </div>
        <div className="m3-field">
          <label htmlFor="onb-site">First site name</label>
          <div className="m3-input-row"><input id="onb-site" value={o.siteName} onChange={e => o.setSiteName(e.target.value)} placeholder="Head Office" /></div>
          {o.fieldErrors.site && <p className="m3-field-hint m3-field-hint--error">{o.fieldErrors.site}</p>}
        </div>
        <div className="m3-field">
          <label htmlFor="onb-code">Site code</label>
          <div className="m3-input-row"><input id="onb-code" value={o.code} onChange={e => o.setCode(e.target.value.toUpperCase())} placeholder="HQ" maxLength={12} /></div>
          {o.fieldErrors.code && <p className="m3-field-hint m3-field-hint--error">{o.fieldErrors.code}</p>}
        </div>
        <div className="m3-field">
          <span className="m3-section-label" style={{ marginBottom: 8, display: 'block' }}>Weekly off</span>
          <M3WeekdayStrip selected={[o.weeklyOff]} onToggle={day => o.setWeeklyOff(day)} />
        </div>
        <div className="m3-field">
          <label htmlFor="onb-days">Salary working days</label>
          <div className="m3-input-row">
            <input id="onb-days" type="number" min={1} max={31} value={o.workingDays} onChange={e => o.setWorkingDays(Number(e.target.value) || 26)} />
          </div>
        </div>
        <M3Div className="m3-surface-card" style={{ padding: '4px 14px', marginBottom: 8 }}>
          <M3Switch label="Seed India holidays" description="Add common public holidays for this year" checked={o.seedHolidays} onChange={o.setSeedHolidays} />
          <M3Switch label="Self-attendance" description="Employees can mark with admin approval" checked={o.selfAttendance} onChange={o.setSelfAttendance} />
          <M3Switch label="Check-in / check-out" description="Record working hours" checked={o.checkIn} onChange={o.setCheckIn} />
        </M3Div>
        <button type="submit" className={`m3-btn m3-btn--primary${o.createMut.isPending ? ' is-loading' : ''}`} disabled={o.createMut.isPending}>
          {o.createMut.isPending && <Spinner size={16} />}
          <Building2 size={18} /> Create workspace
        </button>
      </form>
      <button type="button" className="m3-btn m3-btn--signout" style={{ marginTop: 16 }} onClick={() => void o.onLogoutConfirm()}>
        <LogOut size={16} /> Sign out
      </button>
    </>
  )
}

export function OnboardingMobileContent() {
  return (
    <NativeAuthV3Shell>
      <OnboardingMobileBody />
    </NativeAuthV3Shell>
  )
}