import { useAuth } from '../../../auth/AuthContext'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Div, M3Muted } from '../../components/ui-helpers'

function initials(name?: string | null) {
  const base = (name || 'E').trim()
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

export function EmployeeProfileMobileContent() {
  const { employee } = useAuth()
  useMobileChrome({ title: 'My profile', subtitle: employee?.emp_code ?? '' })

  return (
    <M3Div className="m3-surface-card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
      <M3Div className="m3-avatar" style={{ width: 56, height: 56 }}>{initials(employee?.name)}</M3Div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: '1.125rem' }}>{employee?.name ?? 'Employee'}</div>
        <M3Muted>{employee?.emp_code}</M3Muted>
        <M3Muted style={{ marginTop: 6 }}>
          {employee?.warehouse_name ?? employee?.warehouse?.name ?? 'Site'}
          {' · '}Employee portal
        </M3Muted>
      </div>
    </M3Div>
  )
}