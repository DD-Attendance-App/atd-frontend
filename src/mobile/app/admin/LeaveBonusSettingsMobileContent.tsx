import { useMobileChrome } from '../../integration/MobileChromeContext'
import { LeaveBonusRulesMobileContent } from './LeaveBonusRulesMobileContent'
import { SettingsSubpageBack } from '../shared/SettingsSubpageBack'

export function LeaveBonusSettingsMobileContent() {
  useMobileChrome({ title: 'Leave bonus rules', subtitle: 'Thresholds and compute' })
  return (
    <>
      <SettingsSubpageBack />
      <LeaveBonusRulesMobileContent />
    </>
  )
}
