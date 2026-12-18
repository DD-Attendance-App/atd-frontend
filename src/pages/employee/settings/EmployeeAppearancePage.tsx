import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppearanceSettingsPanel } from '../../../components/settings/AppearanceSettingsPanel'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'

export function EmployeeAppearancePage() {
  return (
    <PageStack style={{ maxWidth: 640 }}>
      <PageSticky>
        <PageHeader
          title="Appearance"
          subtitle="Theme and viewing preferences on this device"
          actions={
            <Link to="/employee/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      <AppearanceSettingsPanel />
    </PageStack>
  )
}