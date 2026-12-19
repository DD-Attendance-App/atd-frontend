import { authFeatures, registrationEnabled } from '../../../lib/auth-redirect'
import { useAuthCapabilities } from '../../../lib/auth-capabilities'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3List, M3Muted, M3Row } from '../../components/ui-helpers'

export function PlatformSettingsMobileContent() {
  const { data: caps } = useAuthCapabilities()
  useMobileChrome({ title: 'Platform settings', subtitle: 'Environment flags (read-only)' })

  const rows = [
    ['Public registration', caps?.publicRegistration ? 'On' : 'Off'],
    ['Dev registration', caps?.devRegistration ? 'On' : 'Off'],
    ['Frontend registration', registrationEnabled() ? 'Open' : 'Closed'],
    ['Google sign-in UI', authFeatures.google ? 'Shown' : 'Hidden'],
    ['Phone OTP API', caps?.phone ? 'Enabled' : 'Disabled'],
  ] as const

  return (
    <>
      <M3List>
        {rows.map(([label, val]) => (
          <M3Row key={label} justify="space-between">
            <M3Muted>{label}</M3Muted>
            <strong>{val}</strong>
          </M3Row>
        ))}
      </M3List>
      <M3Muted style={{ marginTop: 16, lineHeight: 1.45 }}>
        Change backend env and VITE flags on the server. See atd-backend/docs/AUTH.md.
      </M3Muted>
    </>
  )
}