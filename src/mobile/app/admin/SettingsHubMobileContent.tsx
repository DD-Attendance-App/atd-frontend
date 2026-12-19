import {
  Bell, Building2, CalendarCheck, ClipboardList, Info, Palette, Shield, Smartphone, User,
} from 'lucide-react'
import { isNativeApp } from '../../../lib/platform'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { formatMobileBuildInfo } from '../../lib/build-info'
import { SettingsNavMobile, SettingsSection } from '../shared/SettingsNavMobile'

export function SettingsHubMobileContent() {
  useMobileChrome({ title: 'Settings', subtitle: 'Account, workspace & app' })
  const native = isNativeApp()

  return (
    <>
      <SettingsSection title="Account">
        <SettingsNavMobile to="/admin/settings/profile" icon={<User size={18} />} title="My profile" description="Name, email, security" />
      </SettingsSection>
      <SettingsSection title="Workspace">
        <SettingsNavMobile to="/admin/organization" icon={<Building2 size={18} />} title="Company & sites" description="Sites, members, structure" />
        <SettingsNavMobile to="/admin/settings/attendance" icon={<ClipboardList size={18} />} title="Attendance types" description="Codes, colors, salary rules" />
        <SettingsNavMobile to="/admin/settings/attendance#leave-bonus" icon={<Shield size={18} />} title="Leave bonus rules" description="Thresholds and compute" />
      </SettingsSection>
      <SettingsSection title="Preferences">
        <SettingsNavMobile to="/admin/appearance" icon={<Palette size={18} />} title="Appearance" description="Theme, density, text size" />
        <SettingsNavMobile to="/admin/settings/updates" icon={<Smartphone size={18} />} title="App updates" description="Version and manual check" />
        <SettingsNavMobile to="/download" icon={<Info size={18} />} title="About Attivro" description="Version and legal" />
      </SettingsSection>
      <SettingsSection title="Support">
        {!native && <SettingsNavMobile to="/download" icon={<CalendarCheck size={18} />} title="Get the Android app" />}
        <SettingsNavMobile to="/" icon={<Bell size={18} />} title="Help" description="Contact your administrator" />
      </SettingsSection>
      {native && (
        <p className="m3-field-hint" style={{ marginTop: 16 }} data-testid="mobile-build-info">
          Build: {formatMobileBuildInfo()}
        </p>
      )}
    </>
  )
}