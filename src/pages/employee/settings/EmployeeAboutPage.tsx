import { ArrowLeft, CalendarCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppUpdateSettingsPanel } from '../../../components/updates/AppUpdateSettingsPanel'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { isNativeApp } from '../../../lib/platform'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AboutAndUpdatesMobileContent } from '../../../mobile/app/shared/AboutAndUpdatesMobileContent'

function EmployeeAboutMobile() {
  return <AboutAndUpdatesMobileContent settingsBackTo="/employee/settings" />
}

export function EmployeeAboutPage() {
  return <NativePageSwitch mobile={EmployeeAboutMobile} desktop={EmployeeAboutPageDesktop} />
}

function EmployeeAboutPageDesktop() {
  const native = isNativeApp()
  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="About & updates"
          subtitle="Version, channel, and update checks"
          actions={
            <Link to="/employee/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      <div className="panel glass-card" style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="workspace-boot__logo" aria-hidden><CalendarCheck size={22} /></div>
          <div>
            <strong>Attivro</strong>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.8125rem' }}>Workforce attendance & salary</p>
          </div>
        </div>
      </div>
      <AppUpdateSettingsPanel />
      {!native && (
        <Link to="/download" className="btn btn--secondary" style={{ marginTop: 12 }}>
          Android download page
        </Link>
      )}
      <p className="text-muted" style={{ fontSize: '0.75rem', marginTop: 16 }}>
        © {new Date().getFullYear()} Attivro. All rights reserved.
      </p>
    </PageStack>
  )
}
