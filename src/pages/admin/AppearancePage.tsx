import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { AppearanceSettingsPanel } from '../../components/settings/AppearanceSettingsPanel'
import { NativeAppearancePanel } from '../../components/mobile/NativeAppearancePanel'
import { isNativeApp } from '../../lib/platform'

export function AppearancePage() {
  const native = isNativeApp()

  return (
    <PageStack style={native ? undefined : { maxWidth: 640 }}>
      <PageSticky>
        <PageHeader
          title="Appearance"
          subtitle={native ? 'Theme, density, and motion' : 'Theme, density, text size, and motion on this device'}
        />
      </PageSticky>
      {native ? <NativeAppearancePanel /> : <AppearanceSettingsPanel />}
    </PageStack>
  )
}