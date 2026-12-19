import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { MobileShell } from '../components/MobileShell'
import { MobileChromeProvider, useMobileChrome } from '../integration/MobileChromeContext'
import { MobileRouteErrorBoundary } from '../integration/MobileRouteErrorBoundary'
import { NativeMobileAppProvider } from '../integration/NativeMobileAppProvider'
import { EMPLOYEE_TAB_NAV } from './employeeMobileNav'
import { initialsFromUser } from '../lib/initials'

function EmployeeMobileLayoutInner() {
  const { employee } = useAuth()
  const location = useLocation()
  const chrome = useMobileChrome()?.chrome ?? {}
  const wh = employee?.warehouse?.name ?? employee?.warehouse_name ?? 'Workspace'

  return (
    <NativeMobileAppProvider>
      <MobileShell
        mode="app"
        navPreset="employee"
        headerVariant="employee"
        appNav={EMPLOYEE_TAB_NAV}
        showNav={!chrome.hideNav}
        warehouse={wh}
        profileHref="/employee/settings"
        avatarLabel={initialsFromUser(employee?.name, employee?.emp_code)}
        subPage={chrome.title ? { title: chrome.title, subtitle: chrome.subtitle } : undefined}
        stickyFooter={chrome.stickyFooter}
      >
        <MobileRouteErrorBoundary label={location.pathname}>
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