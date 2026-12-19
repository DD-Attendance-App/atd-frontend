import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { LeaveBonusRulesPanel } from '../LeaveBonusRulesPanel'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { LeaveBonusSettingsMobileContent } from '../../../mobile/app/admin/LeaveBonusSettingsMobileContent'

export function LeaveBonusSettingsPage() {
  return <NativePageSwitch mobile={LeaveBonusSettingsMobileContent} desktop={LeaveBonusSettingsPageDesktop} />
}

function LeaveBonusSettingsPageDesktop() {
  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Leave bonus rules"
          subtitle="Thresholds and compute"
          actions={
            <Link to="/admin/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      <LeaveBonusRulesPanel />
    </PageStack>
  )
}
