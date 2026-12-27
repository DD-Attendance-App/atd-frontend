import { Building2, LogOut } from 'lucide-react'
import { Spinner } from '../../../components/ui'
import { useAdminOnboarding } from '../../../pages/admin/onboarding/useAdminOnboarding'
import { useModalNativeBack } from '../../../hooks/useModalNativeBack'
import { NativeAuthV3Shell } from '../../integration/NativeAuthV3Shell'
import { M3Muted } from '../../components/ui-helpers'

function OnboardingMobileBody() {
  const o = useAdminOnboarding()
  useModalNativeBack(true, () => { void o.onLogoutConfirm() })

  if (o.loading) return null

  return (
    <>
      <M3Muted style={{ marginBottom: 16, lineHeight: 1.45 }}>
        Welcome, {o.displayName}. Create your company workspace — only you and people you invite will see this data.
      </M3Muted>
      {o.error && <div className="alert alert--danger" style={{ marginBottom: 12 }}>{o.error}</div>}
      <form onSubmit={o.onSubmit} noValidate className="m3-form-stack">
        <div className="m3-field">
          <label htmlFor="onb-company">Company name</label>
          <div className="m3-input-row"><input id="onb-company" value={o.company} onChange={e => o.setCompany(e.target.value)} placeholder="Acme Logistics" /></div>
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
          <label htmlFor="onb-wo">Weekly off</label>
          <select id="onb-wo" value={o.weeklyOff} onChange={e => o.setWeeklyOff(Number(e.target.value))}>
            {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((label, i) => (
              <option key={label} value={i}>{label}</option>
            ))}
          </select>
        </div>
        <div className="m3-field">
          <label htmlFor="onb-days">Salary working days</label>
          <div className="m3-input-row">
            <input id="onb-days" type="number" min={1} max={31} value={o.workingDays} onChange={e => o.setWorkingDays(Number(e.target.value) || 26)} />
          </div>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={o.seedHolidays} onChange={e => o.setSeedHolidays(e.target.checked)} /> Seed India holidays
        </label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={o.selfAttendance} onChange={e => o.setSelfAttendance(e.target.checked)} /> Self-attendance (approval)
        </label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, marginBottom: 8 }}>
          <input type="checkbox" checked={o.checkIn} onChange={e => o.setCheckIn(e.target.checked)} /> Check-in / check-out
        </label>
        <button type="submit" className={`m3-btn m3-btn--primary${o.createMut.isPending ? ' is-loading' : ''}`} disabled={o.createMut.isPending}>
          {o.createMut.isPending && <Spinner size={16} />}
          <Building2 size={18} /> Create workspace
        </button>
      </form>
      <button type="button" className="m3-btn m3-btn--ghost" style={{ marginTop: 16 }} onClick={() => void o.onLogoutConfirm()}>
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