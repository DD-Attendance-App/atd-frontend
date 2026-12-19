import { useNavigate } from 'react-router-dom'
import { Info, LogOut, Palette, Smartphone, User } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { isNativeApp } from '../../lib/platform'
import { SettingsNavRow } from '../../components/settings/SettingsNavRow'
import { SettingsUserCard } from '../../components/settings/SettingsUserCard'

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { EmployeeSettingsMobileContent } from '../../mobile/app/employee/EmployeeSettingsMobileContent'

export function EmployeeSettingsPage() {
  return <NativePageSwitch mobile={EmployeeSettingsMobileContent} desktop={EmployeeSettingsPageDesktop} />
}

function EmployeeSettingsPageDesktop() {
  const { employee, logout } = useAuth()
  const navigate = useNavigate()
  const site = employee?.warehouse_name ?? employee?.warehouse?.name

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  const subtitle = [employee?.emp_code, site].filter(Boolean).join(' · ') || 'Employee portal'

  const native = isNativeApp()

  return (
    <PageStack className={native ? 'settings-hub--native' : 'settings-hub--compact'}>
      <PageSticky>
        <PageHeader title="Settings" subtitle="Account, preferences, and app updates" />
      </PageSticky>

      <SettingsUserCard
        name={employee?.name}
        subtitle={subtitle}
        profileHref="/employee/settings/profile"
      />

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Account</h2>
        <SettingsNavRow
          to="/employee/settings/profile"
          icon={<User size={18} />}
          title="My profile"
          description="Display name, code, PIN info"
        />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Preferences</h2>
        <SettingsNavRow
          to="/employee/settings/appearance"
          icon={<Palette size={18} />}
          title="Appearance"
          description="Theme, density, text size, motion"
        />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Application</h2>
        <SettingsNavRow
          to="/employee/settings/updates"
          icon={<Smartphone size={18} />}
          title="App updates"
          description="Installed version & check for updates"
        />
        <SettingsNavRow
          to="/employee/settings/about"
          icon={<Info size={18} />}
          title="About Attivro"
          description="Version & release notes"
        />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Support</h2>
        <SettingsNavRow
          to="/download"
          icon={<Info size={18} />}
          title="Help & support"
          description="Android download · contact your site admin for PIN help"
        />
      </section>

      <button type="button" className="btn btn--danger" onClick={() => void onSignOut()}>
        <LogOut size={16} /> Sign out
      </button>
    </PageStack>
  )
}