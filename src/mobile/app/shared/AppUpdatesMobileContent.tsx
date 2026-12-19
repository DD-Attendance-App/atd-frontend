import { AppUpdateSettingsPanel } from '../../../components/updates/AppUpdateSettingsPanel'
import { useMobileChrome } from '../../integration/MobileChromeContext'

export function AppUpdatesMobileContent() {
  useMobileChrome({ title: 'App updates', subtitle: 'Installed version and update checks' })
  return <AppUpdateSettingsPanel />
}