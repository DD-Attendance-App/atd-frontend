import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { FileKey2, ScrollText, Settings, Shield } from 'lucide-react'
import { androidUi, adminScope } from '../../lib/android-ui'
import { useAuth } from '../../auth/AuthContext'
import { MobileShell } from '../components/MobileShell'
import { NativeMoreSheet } from '../components/NativeMoreSheet'
import { MobileChromeProvider, useMobileChromeState } from '../integration/MobileChromeContext'
import { MobileRouteErrorBoundary } from '../integration/MobileRouteErrorBoundary'
import { NativeMobileAppProvider } from '../integration/NativeMobileAppProvider'
import { PLATFORM_MORE_LINKS, PLATFORM_TAB_NAV, platformMoreActive } from './platformMobileNav'
import { initialsFromUser } from '../lib/initials'
import { PlatformMfaGate } from '../../pages/platform/PlatformMfaGate'

const PLATFORM_MORE_ICONS = {
  '/platform/plans': FileKey2,
  '/platform/permissions': Shield,
  '/platform/audit': ScrollText,
  '/platform/settings': Settings,
} as const

function PlatformMobileLayoutInner() {
  const { admin } = useAuth()
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const chrome = useMobileChromeState()

  useEffect(() => { setMoreOpen(false) }, [location.pathname])

  const moreTabActive = platformMoreActive(location.pathname) || moreOpen

  return (
    <NativeMobileAppProvider>
      <MobileShell
        pagePath={androidUi() ? `${adminScope(admin)}:${location.pathname}` : undefined}
        mode="app"
        navPreset="platform"
        headerVariant="platform"
        appNav={PLATFORM_TAB_NAV}
        showNav={!chrome.hideNav}
        profileHref="/platform/settings"
        avatarLabel={initialsFromUser(admin?.display_name, admin?.email)}
        subPage={chrome.title ? { title: chrome.title, subtitle: chrome.subtitle } : undefined}
        onMoreTab={() => setMoreOpen(true)}
        moreTabActive={moreTabActive}
      >
        <MobileRouteErrorBoundary label={location.pathname}>
          <PlatformMfaGate>
            <Outlet />
          </PlatformMfaGate>
        </MobileRouteErrorBoundary>
      </MobileShell>
      {moreOpen && (
        <NativeMoreSheet onClose={() => setMoreOpen(false)}>
          {PLATFORM_MORE_LINKS.map(link => {
            const Icon = PLATFORM_MORE_ICONS[link.to as keyof typeof PLATFORM_MORE_ICONS] ?? Settings
            return (
              <NavLink key={link.to} to={link.to} className="m3-list-row m3-list-row--tap" onClick={() => setMoreOpen(false)} style={{ textDecoration: 'none' }}>
                <Icon size={20} color="var(--m3-primary)" />
                <span style={{ flex: 1, fontWeight: 600 }}>{link.label}</span>
              </NavLink>
            )
          })}
        </NativeMoreSheet>
      )}
    </NativeMobileAppProvider>
  )
}

export function PlatformMobileLayout() {
  return (
    <MobileChromeProvider>
      <PlatformMobileLayoutInner />
    </MobileChromeProvider>
  )
}
