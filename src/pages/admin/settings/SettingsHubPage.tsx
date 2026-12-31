import {
  Bell, Building2, CalendarCheck, Clock, ClipboardList, Info, LogOut, Palette, Shield, User,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { SettingsNavRow } from '../../../components/settings/SettingsNavRow'
import { isNativeApp } from '../../../lib/platform'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { SettingsHubMobileContent } from '../../../mobile/app/admin/SettingsHubMobileContent'

export function AdminSettingsHubPage() {
  return <NativePageSwitch mobile={SettingsHubMobileContent} desktop={AdminSettingsHubPageDesktop} />
}

function AdminSettingsHubPageDesktop() {
  const native = isNativeApp()
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <PageStack className={native ? 'settings-hub--native' : undefined}>
      <PageSticky>
        <PageHeader title="Settings" subtitle="Account, workspace, and app preferences" />
      </PageSticky>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Account</h2>
        <SettingsNavRow to="/admin/settings/profile" icon={<User size={18} />} title="My profile" description="Name, email, security" />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Workspace</h2>
        <SettingsNavRow to="/admin/organization" icon={<Building2 size={18} />} title="Company & sites" description="Sites, members, structure" />
        <SettingsNavRow to="/admin/settings/attendance" icon={<ClipboardList size={18} />} title="Attendance types" description="Codes, colors, salary rules" />
        <SettingsNavRow to="/admin/settings/automation" icon={<CalendarCheck size={18} />} title="Attendance automation" description="Self-mark, calendar, missing, reminders" />
        <SettingsNavRow to="/admin/settings/workforce" icon={<Clock size={18} />} title="Workforce management" description="Shifts, hours, leave balances, overtime" />
        <SettingsNavRow to="/admin/settings/leave-bonus" icon={<Shield size={18} />} title="Leave bonus rules" description="Thresholds and compute" />
        <SettingsNavRow to="/admin/settings/company-branding" icon={<Building2 size={18} />} title="Company & payslips" description="Logo, business info for PDF payslips" />
        <SettingsNavRow to="/admin/settings/audit" icon={<Shield size={18} />} title="Audit history" description="Payroll, attendance, and settings changes" />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Preferences</h2>
        <SettingsNavRow to="/admin/appearance" icon={<Palette size={18} />} title="Appearance" description="Theme, density, motion" />
        <SettingsNavRow to="/admin/settings/notifications" icon={<Bell size={18} />} title="Notifications" description="Push alerts on this device" />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Application</h2>
        <SettingsNavRow to="/admin/settings/about" icon={<Info size={18} />} title="About & updates" description="Version, channel, check for updates" />
        {!native && (
          <SettingsNavRow to="/download" icon={<CalendarCheck size={18} />} title="Get the Android app" description="Website download page" />
        )}
      </section>

      <button type="button" className="btn btn--danger" onClick={() => void onSignOut()}>
        <LogOut size={16} /> Sign out
      </button>
    </PageStack>
  )
}
