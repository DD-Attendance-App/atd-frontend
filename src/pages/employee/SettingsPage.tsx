import { Info, Smartphone, User } from 'lucide-react'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { SettingsNavRow } from '../../components/settings/SettingsNavRow'
import { isAndroidInAppUpdatesEnabled } from '../../lib/releases/update-service'

export function EmployeeSettingsPage() {
  return (
    <PageStack>
      <PageSticky>
        <PageHeader title="Settings" subtitle="Your account and app preferences" />
      </PageSticky>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Account</h2>
        <SettingsNavRow to="/employee/settings/profile" icon={<User size={18} />} title="My profile" />
      </section>

      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Preferences</h2>
        {isAndroidInAppUpdatesEnabled() && (
          <SettingsNavRow to="/employee/settings/updates" icon={<Smartphone size={18} />} title="App updates" />
        )}
        <SettingsNavRow to="/download" icon={<Info size={18} />} title="About Attivro" />
      </section>
    </PageStack>
  )
}