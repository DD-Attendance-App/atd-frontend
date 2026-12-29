import { Outlet, useLocation } from 'react-router-dom'
import { androidUi } from '../../lib/android-ui'
import { useAuth } from '../../auth/AuthContext'
import { useAndroidPush } from '../../lib/push-notifications'
import { PushPermissionNotice } from '../../components/PushPermissionNotice'
import { MobileShell } from '../components/MobileShell'
import { MobileChromeProvider, useMobileChromeState } from '../integration/MobileChromeContext'
import { MobileRouteErrorBoundary } from '../integration/MobileRouteErrorBoundary'
import { NativeMobileAppProvider } from '../integration/NativeMobileAppProvider'
import { EMPLOYEE_TAB_NAV } from './employeeMobileNav'
import { initialsFromUser } from '../lib/initials'

function EmployeeMobileLayoutInner() {
  const { employee, empToken } = useAuth()
  const location = useLocation()
  const chrome = useMobileChromeState()
  const wh = employee?.warehouse?.name ?? employee?.warehouse_name ?? 'Workspace'

  const pushStatus = useAndroidPush('employee', empToken, employee?.company_id, employee?.id)

  return (
    <NativeMobileAppProvider>
      <MobileShell
        pagePath={androidUi() ? `${employee?.id}:${location.pathname}` : undefined}
        mode="app"
        navPreset="employee"
        headerVariant="employee"
        appNav={EMPLOYEE_TAB_NAV}
        showNav={!chrome.hideNav}
        warehouse={wh}
        profileHref="/employee/settings"
        avatarLabel={initialsFromUser(employee?.name, employee?.emp_code)}
        subPage={chrome.title ? { title: chrome.title, subtitle: chrome.subtitle } : undefined}
      >
        <MobileRouteErrorBoundary label={location.pathname}>
          <PushPermissionNotice status={pushStatus} />
          <Outlet />
        </MobileRouteErrorBoundary>
      </MobileShell>
    </NativeMobileAppProvider>
  )
}

export function EmployeeMobileLayout() {
  return (
    <MobileChromeProvider>
      <EmployeeMobileLayoutInner />
    </MobileChromeProvider>
  )
}
