import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppearanceSettingsPanel } from '../../../components/settings/AppearanceSettingsPanel'
import { NativeAppearancePanel } from '../../../components/mobile/NativeAppearancePanel'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { isNativeApp } from '../../../lib/platform'

import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { EmployeeAppearanceMobileContent } from '../../../mobile/app/employee/EmployeeAppearanceMobileContent'

export function EmployeeAppearancePage() {
  return <NativePageSwitch mobile={EmployeeAppearanceMobileContent} desktop={EmployeeAppearancePageDesktop} />
}

function EmployeeAppearancePageDesktop() {
  const native = isNativeApp()

  return (
    <PageStack className={native ? undefined : 'pref-page'} style={native ? undefined : { maxWidth: 640 }}>
      <PageSticky>
        <PageHeader
          title="Appearance"
          subtitle={native ? 'Theme, density, and motion' : 'Theme and viewing preferences on this device'}
          actions={
            <Link to="/employee/settings" className="btn btn--ghost btn--sm settings-subnav">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      {native ? <NativeAppearancePanel /> : <AppearanceSettingsPanel />}
    </PageStack>
  )
}