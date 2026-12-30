import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AboutSettingsDesktop } from '../../components/settings/AboutSettingsDesktop'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { AboutAndUpdatesMobileContent } from '../../mobile/app/shared/AboutAndUpdatesMobileContent'

function PlatformAboutMobile() {
  return <AboutAndUpdatesMobileContent settingsBackTo="/platform/settings" downloadPortal="platform" />
}

export function PlatformAboutPage() {
  return <NativePageSwitch mobile={PlatformAboutMobile} desktop={PlatformAboutDesktop} />
}

function PlatformAboutDesktop() {
  return (
    <PageStack variant="platform" className="pref-page">
      <PageSticky>
        <PageHeader
          title="About & updates"
          subtitle="Version, channel, and update checks"
          actions={
            <Link to="/platform/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      <AboutSettingsDesktop downloadPortal="platform" />
    </PageStack>
  )
}