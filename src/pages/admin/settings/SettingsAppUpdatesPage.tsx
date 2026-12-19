import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppUpdateSettingsPanel } from '../../../components/updates/AppUpdateSettingsPanel'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AppUpdatesMobileContent } from '../../../mobile/app/shared/AppUpdatesMobileContent'

export function SettingsAppUpdatesPage() {
  return <NativePageSwitch mobile={AppUpdatesMobileContent} desktop={SettingsAppUpdatesPageDesktop} />
}

function SettingsAppUpdatesPageDesktop() {
  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="App updates"
          subtitle="Installed version and update checks"
          actions={
            <Link to="/admin/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      <AppUpdateSettingsPanel />
    </PageStack>
  )
}