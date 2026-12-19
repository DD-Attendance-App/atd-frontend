import { Link } from 'react-router-dom'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { LeaveBonusRulesMobileContent } from './LeaveBonusRulesMobileContent'

export function LeaveBonusSettingsMobileContent() {
  useMobileChrome({ title: 'Leave bonus rules', subtitle: 'Thresholds and compute' })

  return (
    <>
      <Link to="/admin/settings" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 12, minHeight: 36 }}>
        ‹ Settings
      </Link>
      <LeaveBonusRulesMobileContent />
    </>
  )
}
