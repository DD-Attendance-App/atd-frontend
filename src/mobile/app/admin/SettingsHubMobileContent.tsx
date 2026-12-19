import {
  Building2, CalendarCheck, ClipboardList, Info, LogOut, Palette, Shield, User,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { isNativeApp } from '../../../lib/platform'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { formatMobileBuildInfo } from '../../lib/build-info'
import { SettingsNavMobile, SettingsSection } from '../shared/SettingsNavMobile'

export function SettingsHubMobileContent() {
  useMobileChrome({ title: 'Settings', subtitle: 'Account, workspace & app' })
  const native = isNativeApp()
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <>
      <SettingsSection title="Account">
        <SettingsNavMobile to="/admin/settings/profile" icon={<User size={18} />} title="My profile" description="Name, email, security" />
      </SettingsSection>
      <SettingsSection title="Workspace">
        <SettingsNavMobile to="/admin/organization" icon={<Building2 size={18} />} title="Company & sites" description="Sites, members, structure" />
        <SettingsNavMobile to="/admin/settings/attendance" icon={<ClipboardList size={18} />} title="Attendance types" description="Codes, colors, salary rules" />
        <SettingsNavMobile to="/admin/settings/leave-bonus" icon={<Shield size={18} />} title="Leave bonus rules" description="Thresholds and compute" />
      </SettingsSection>
      <SettingsSection title="Preferences">
        <SettingsNavMobile to="/admin/appearance" icon={<Palette size={18} />} title="Appearance" description="Theme, density, text size" />
      </SettingsSection>
      <SettingsSection title="Application">
        <SettingsNavMobile to="/admin/settings/about" icon={<Info size={18} />} title="About & updates" description="Version, channel, check for updates" />
        {!native && (
          <SettingsNavMobile to="/download" icon={<CalendarCheck size={18} />} title="Get the Android app" description="Website download page" />
        )}
      </SettingsSection>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 8 }} onClick={() => void onSignOut()}>
        <LogOut size={18} /> Sign out
      </button>
      {native && (
        <p className="m3-field-hint" style={{ marginTop: 16 }} data-testid="mobile-build-info">
          Build: {formatMobileBuildInfo()}
        </p>
      )}
    </>
  )
}
