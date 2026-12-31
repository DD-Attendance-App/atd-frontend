import { Bell, Info, LogOut, Palette } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { authFeatures, registrationEnabled } from '../../../lib/auth-redirect'
import { useAuthCapabilities } from '../../../lib/auth-capabilities'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { SettingsNavMobile, SettingsSection } from '../shared/SettingsNavMobile'

export function PlatformSettingsMobileContent() {
  const { data: caps } = useAuthCapabilities()
  const { logout } = useAuth()
  const navigate = useNavigate()
  useMobileChrome({ title: 'Settings', subtitle: 'Platform & application' })

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  const rows = [
    ['Public registration', caps?.publicRegistration ? 'On' : 'Off'],
    ['Dev registration', caps?.devRegistration ? 'On' : 'Off'],
    ['Frontend registration', registrationEnabled() ? 'Open' : 'Closed'],
    ['Google sign-in UI', authFeatures.google ? 'Shown' : 'Hidden'],
    ['Phone OTP API', caps?.phone ? 'Enabled' : 'Disabled'],
  ] as const

  return (
    <>
      <SettingsSection title="Platform">
        <M3List>
          {rows.map(([label, val]) => (
            <M3Row key={label} justify="space-between" style={{ marginBottom: 8 }}>
              <M3Muted>{label}</M3Muted>
              <strong>{val}</strong>
            </M3Row>
          ))}
        </M3List>
        <M3Muted style={{ marginTop: 8, lineHeight: 1.45 }}>
          Change backend env and VITE flags on the server. See atd-backend/docs/AUTH.md.
        </M3Muted>
      </SettingsSection>
      <SettingsSection title="Preferences">
        <SettingsNavMobile to="/platform/appearance" icon={<Palette size={18} />} title="Appearance" description="Theme, density, text size" />
        <SettingsNavMobile to="/platform/settings/notifications" icon={<Bell size={18} />} title="Notifications" description="Push alerts on this device" />
      </SettingsSection>
      <SettingsSection title="Application">
        <SettingsNavMobile to="/platform/settings/about" icon={<Info size={18} />} title="About & updates" description="Version, channel, check for updates" />
      </SettingsSection>
      <button type="button" className="m3-btn m3-btn--signout" style={{ marginTop: 16 }} onClick={() => void onSignOut()}>
        <LogOut size={18} /> Sign out
      </button>
    </>
  )
}
