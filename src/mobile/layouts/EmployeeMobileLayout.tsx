import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { isNativeApp } from '../../lib/platform'
import { initAndroidPush } from '../../lib/push-notifications'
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

  useEffect(() => {
    if (!empToken || !isNativeApp()) return
    void initAndroidPush({ audience: 'employee', authToken: empToken })
  }, [empToken])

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