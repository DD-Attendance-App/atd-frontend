import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { FileKey2, ScrollText, Settings, Shield, X } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { MobileShell } from '../components/MobileShell'
import { MobileChromeProvider, useMobileChrome } from '../integration/MobileChromeContext'
import { MobileRouteErrorBoundary } from '../integration/MobileRouteErrorBoundary'
import { NativeMobileAppProvider } from '../integration/NativeMobileAppProvider'
import { PLATFORM_MORE_LINKS, PLATFORM_TAB_NAV, platformMoreActive } from './platformMobileNav'
import { initialsFromUser } from '../lib/initials'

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
  const chrome = useMobileChrome()?.chrome ?? {}

  useEffect(() => { setMoreOpen(false) }, [location.pathname])
  useModalNativeBack(moreOpen, () => setMoreOpen(false))

  const moreTabActive = platformMoreActive(location.pathname) || moreOpen

  return (
    <NativeMobileAppProvider>
      <MobileShell
        mode="app"
        navPreset="platform"
        headerVariant="platform"
        appNav={PLATFORM_TAB_NAV}
        showNav={!chrome.hideNav}
        profileHref="/platform/settings"
        avatarLabel={initialsFromUser(admin?.display_name, admin?.email)}
        subPage={chrome.title ? { title: chrome.title, subtitle: chrome.subtitle } : undefined}
        stickyFooter={chrome.stickyFooter}
        onMoreTab={() => setMoreOpen(true)}
        moreTabActive={moreTabActive}
      >
        <MobileRouteErrorBoundary label={location.pathname}>
          <Outlet />
        </MobileRouteErrorBoundary>
      </MobileShell>
      {moreOpen && (
        <div className="m3-sheet-scrim">
          <div className="m3-sheet">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>More</strong>
              <button type="button" className="m3-icon-btn" aria-label="Close" onClick={() => setMoreOpen(false)}><X size={20} /></button>
            </div>
            {PLATFORM_MORE_LINKS.map(link => {
              const Icon = PLATFORM_MORE_ICONS[link.to as keyof typeof PLATFORM_MORE_ICONS] ?? Settings
              return (
                <NavLink key={link.to} to={link.to} className="m3-list-row m3-list-row--tap" onClick={() => setMoreOpen(false)} style={{ textDecoration: 'none' }}>
                  <Icon size={20} color="var(--m3-primary)" />
                  <span style={{ flex: 1, fontWeight: 600 }}>{link.label}</span>
                </NavLink>
              )
            })}
          </div>
        </div>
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