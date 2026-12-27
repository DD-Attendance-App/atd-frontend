import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { apiGet } from '../../lib/api'
import { HolidayMarkPrompt } from '../../components/HolidayMarkPrompt'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { WorkspacePreparing } from '../../components/WorkspacePreparing'
import { useWarehouse } from '../../lib/warehouse'
import { tenantQueryKey } from '../../lib/tenant-query'
import { MobileShell } from '../components/MobileShell'
import { MobileChromeProvider, useMobileChromeState } from '../integration/MobileChromeContext'
import { MobileRouteErrorBoundary } from '../integration/MobileRouteErrorBoundary'
import { NativeMobileAppProvider } from '../integration/NativeMobileAppProvider'
import { ADMIN_MORE_LINKS, ADMIN_TAB_NAV, adminActiveTab } from './adminMobileNav'
import { initialsFromUser } from '../lib/initials'
import { CompanySwitcher } from '../../components/CompanySwitcher'
import { initAndroidPush } from '../../lib/push-notifications'
import { isNativeApp } from '../../lib/platform'

function AdminMobileLayoutInner() {
  const { admin, adminToken } = useAuth()
  const {
    warehouses, activeWarehouseId, activeWarehouse, setActiveWarehouseId, loading: whLoading,
  } = useWarehouse()
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const chrome = useMobileChromeState()

  useEffect(() => { setMoreOpen(false) }, [location.pathname])
  useModalNativeBack(moreOpen, () => setMoreOpen(false))

  useEffect(() => {
    if (!adminToken || !isNativeApp()) return
    void initAndroidPush({ audience: 'admin', authToken: adminToken })
  }, [adminToken])

  const pendingQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'admin-requests', 'pending', activeWarehouseId),
    queryFn: () => {
      const qs = new URLSearchParams({ status: 'pending' })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<{ requests: unknown[] }>(`/api/admin/requests?${qs}`, adminToken!)
    },
    enabled: !!adminToken,
    refetchInterval: 90_000,
  })
  const pendingCount = pendingQ.data?.requests?.length ?? 0

  const isOnboarding = location.pathname.startsWith('/admin/onboarding')
  const needsOnboarding = !whLoading && warehouses.length === 0
  const onboardShell = isOnboarding || whLoading || needsOnboarding

  if (onboardShell) {
    const holdRoutes = whLoading && !isOnboarding
    return (
      <NativeMobileAppProvider>
        {holdRoutes ? <WorkspacePreparing /> : (
          <MobileRouteErrorBoundary label={location.pathname}>
            <Outlet />
          </MobileRouteErrorBoundary>
        )}
      </NativeMobileAppProvider>
    )
  }

  const whName = activeWarehouse?.name ?? 'Warehouse'
  const moreTabActive = adminActiveTab(location.pathname) === 'more' || moreOpen
  const isSubChrome = Boolean(chrome.title)

  const nav = ADMIN_TAB_NAV.map(item =>
    item.id === 'more'
      ? { ...item, badge: pendingCount }
      : item,
  )

  const companySwitch = <CompanySwitcher compact className="m3-wh-chip-wrap" />

  const warehouseSelect = warehouses.length > 0 ? (
    <select
      aria-label="Workspace"
      className="m3-select m3-wh-chip"
      style={{ maxWidth: '46%', minHeight: 36, padding: '4px 8px', fontSize: '0.75rem' }}
      value={activeWarehouseId ?? ''}
      onChange={e => setActiveWarehouseId(e.target.value || null)}
    >
      {warehouses.map(w => (
        <option key={w.id} value={w.id}>{w.name}</option>
      ))}
    </select>
  ) : (
    <span className="m3-wh-chip" title={whName}>{whName}</span>
  )

  return (
    <NativeMobileAppProvider>
      <MobileShell
        mode="app"
        appNav={nav}
        showNav={!chrome.hideNav}
        warehouse={whName}
        warehouseSelect={<>{companySwitch}{warehouseSelect}</>}
        profileHref="/admin/settings/profile"
        avatarLabel={initialsFromUser(admin?.display_name, admin?.email)}
        subPage={isSubChrome ? { title: chrome.title!, subtitle: chrome.subtitle } : undefined}
        onMoreTab={() => setMoreOpen(true)}
        moreTabActive={moreTabActive}
      >
        <MobileRouteErrorBoundary label={location.pathname}>
          <Outlet />
        </MobileRouteErrorBoundary>
      </MobileShell>

      {moreOpen && (
        <AdminMoreSheet pending={pendingCount} onClose={() => setMoreOpen(false)} />
      )}
      <HolidayMarkPrompt />
    </NativeMobileAppProvider>
  )
}

function AdminMoreSheet({ pending, onClose }: { pending: number; onClose: () => void }) {
  useModalNativeBack(true, onClose)
  return (
    <div className="m3-sheet-scrim">
      <div className="m3-sheet">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontWeight: 800 }}>More</span>
          <button type="button" className="m3-icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        {ADMIN_MORE_LINKS.map(link => {
          const badge = link.to === '/admin/requests' ? pending : 0
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className="m3-list-row m3-list-row--tap"
              onClick={onClose}
              style={{ textDecoration: 'none' }}
            >
              <link.icon size={20} color="var(--m3-primary)" />
              <span style={{ flex: 1, fontWeight: 600 }}>{link.label}</span>
              {badge > 0 && <span className="m3-chip m3-chip--warn">{badge}</span>}
            </NavLink>
          )
        })}
      </div>
    </div>
  )
}

export function AdminMobileLayout() {
  return (
    <MobileChromeProvider>
      <AdminMobileLayoutInner />
    </MobileChromeProvider>
  )
}