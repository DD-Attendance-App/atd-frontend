import { Bell, Settings } from 'lucide-react'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { SettingsNavRow } from '../../components/settings/SettingsNavRow'
import { authFeatures, registrationEnabled } from '../../lib/auth-redirect'
import { useAuthCapabilities } from '../../lib/auth-capabilities'

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformSettingsMobileContent } from '../../mobile/app/platform/PlatformSettingsMobileContent'

export function PlatformSettingsPage() {
  return <NativePageSwitch mobile={PlatformSettingsMobileContent} desktop={PlatformSettingsPageDesktop} />
}

function PlatformSettingsPageDesktop() {
  const { data: caps } = useAuthCapabilities()

  return (
    <PageStack variant="platform">
      <PageSticky>
        <PageHeader
          title={<> <Settings size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Platform settings</>}
          subtitle="Environment flags (read-only reference for operators)"
        />
      </PageSticky>
      <div className="panel glass-card">
        <div className="panel__body" style={{ display: 'grid', gap: 12 }}>
          <div className="platform-stat-row">
            <span>Public registration</span>
            <strong>{caps?.publicRegistration ? 'On' : 'Off'}</strong>
          </div>
          <div className="platform-stat-row">
            <span>Dev registration (local)</span>
            <strong>{caps?.devRegistration ? 'On' : 'Off'}</strong>
          </div>
          <div className="platform-stat-row">
            <span>Frontend registration gate</span>
            <strong>{registrationEnabled() ? 'Open' : 'Closed'}</strong>
          </div>
          <div className="platform-stat-row">
            <span>Google button (UI)</span>
            <strong>{authFeatures.google ? 'Shown' : 'Hidden'}</strong>
          </div>
          <div className="platform-stat-row">
            <span>Phone OTP (API)</span>
            <strong>{caps?.phone ? 'Enabled' : 'Disabled'}</strong>
          </div>
          <p className="text-muted" style={{ fontSize: 13, marginTop: 8 }}>
            Change backend env (`PUBLIC_REGISTRATION`, `DEV_REGISTRATION`, `AUTH_PHONE_ENABLED`) and frontend
            `VITE_*` flags. See <code>atd-backend/docs/AUTH.md</code> for Supabase provider setup.
          </p>
        </div>
      </div>
      <section className="settings-hub-section">
        <h2 className="settings-hub-section__title">Device</h2>
        <SettingsNavRow
          to="/platform/settings/notifications"
          icon={<Bell size={18} />}
          title="Notifications"
          description="Push alerts on this device"
        />
      </section>
    </PageStack>
  )
}