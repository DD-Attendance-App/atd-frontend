import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { AppearanceSettingsPanel } from '../../components/settings/AppearanceSettingsPanel'
import { NativeAppearancePanel } from '../../components/mobile/NativeAppearancePanel'
import { isNativeApp } from '../../lib/platform'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { AppearanceMobileContent } from '../../mobile/app/admin/AppearanceMobileContent'

export function AppearancePage() {
  return <NativePageSwitch mobile={AppearanceMobileContent} desktop={AppearancePageDesktop} />
}

function AppearancePageDesktop() {
  const native = isNativeApp()

  return (
    <PageStack className={native ? undefined : 'pref-page'} style={native ? undefined : { maxWidth: 640 }}>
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