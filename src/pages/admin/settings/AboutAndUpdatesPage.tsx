import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AboutSettingsDesktop } from '../../../components/settings/AboutSettingsDesktop'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AboutAndUpdatesMobileContent } from '../../../mobile/app/shared/AboutAndUpdatesMobileContent'

function AdminAboutMobile() {
  return <AboutAndUpdatesMobileContent settingsBackTo="/admin/settings" />
}

export function AdminAboutAndUpdatesPage() {
  return <NativePageSwitch mobile={AdminAboutMobile} desktop={AboutAndUpdatesDesktop} />
}

function AboutAndUpdatesDesktop() {
  return (
    <PageStack className="pref-page">
      <PageSticky>
        <PageHeader
          title="About & updates"
          subtitle="Version, channel, and update checks"
          actions={
            <Link to="/admin/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      <AboutSettingsDesktop />
    </PageStack>
  )
}