import { Bell, Info, LogOut, Palette, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { SettingsNavMobile, SettingsSection } from '../shared/SettingsNavMobile'

export function EmployeeSettingsMobileContent() {
  const { employee, logout } = useAuth()
  const navigate = useNavigate()
  const site = employee?.warehouse_name ?? employee?.warehouse?.name
  const subtitle = [employee?.emp_code, site].filter(Boolean).join(' · ') || 'Employee portal'

  useMobileChrome({ title: 'Settings', subtitle })

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <>
      <SettingsSection title="Account">
        <SettingsNavMobile to="/employee/settings/profile" icon={<User size={18} />} title="My profile" description="Display name, code, PIN info" />
      </SettingsSection>
      <SettingsSection title="Preferences">
        <SettingsNavMobile to="/employee/settings/appearance" icon={<Palette size={18} />} title="Appearance" description="Theme, density, text size" />
        <SettingsNavMobile to="/employee/settings/notifications" icon={<Bell size={18} />} title="Notifications" description="Push alerts on this device" />
      </SettingsSection>
      <SettingsSection title="Application">
        <SettingsNavMobile to="/employee/settings/about" icon={<Info size={18} />} title="About & updates" description="Version, channel, check for updates" />
      </SettingsSection>
      <button type="button" className="m3-btn m3-btn--signout" style={{ marginTop: 16 }} onClick={() => void onSignOut()}>
        <LogOut size={18} /> Sign out
      </button>
    </>
  )
}
