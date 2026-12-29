import { useMobileChrome } from '../../integration/MobileChromeContext'
import { LeaveBonusRulesMobileContent } from './LeaveBonusRulesMobileContent'

export function LeaveBonusSettingsMobileContent() {
  useMobileChrome({ title: 'Leave bonus rules', subtitle: 'Thresholds and compute' })
  return <LeaveBonusRulesMobileContent />
}
