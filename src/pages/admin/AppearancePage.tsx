import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { AppearanceSettingsPanel } from '../../components/settings/AppearanceSettingsPanel'

export function AppearancePage() {
  return (
    <PageStack style={{ maxWidth: 640 }}>
      <PageSticky>
        <PageHeader title="Appearance" subtitle="Theme, density, text size, and motion on this device" />
      </PageSticky>
      <AppearanceSettingsPanel />
    </PageStack>
  )
}