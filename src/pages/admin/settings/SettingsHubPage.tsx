import {
  Bell, Building2, CalendarCheck, ClipboardList, Info, Palette, Shield, Smartphone, User,
} from 'lucide-react'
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
        <SettingsNavRow to="/admin/settings/attendance#leave-bonus" icon={<Shield size={18} />} title="Leave bonus rules" description="Thresholds and compute" />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Preferences</h2>
        <SettingsNavRow to="/admin/appearance" icon={<Palette size={18} />} title="Appearance" description="Theme, density, motion" />
        <SettingsNavRow to="/admin/settings/updates" icon={<Smartphone size={18} />} title="App updates" description="Version and manual check" />
        <SettingsNavRow to="/download" icon={<Info size={18} />} title="About Attivro" description="Version and download" />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Support</h2>
        <SettingsNavRow to="/download" icon={<CalendarCheck size={18} />} title="Get the Android app" />
        <SettingsNavRow to="/" icon={<Bell size={18} />} title="Help" description="Contact your admin for account help" />
      </section>
    </PageStack>
  )
}