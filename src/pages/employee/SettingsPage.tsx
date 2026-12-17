import { Settings } from 'lucide-react'
import { AppUpdateSettingsPanel } from '../../components/updates/AppUpdateSettingsPanel'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'

export function EmployeeSettingsPage() {
  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title={<> <Settings size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Settings</>}
          subtitle="App version and updates"
        />
      </PageSticky>
      <AppUpdateSettingsPanel />
    </PageStack>
  )
}