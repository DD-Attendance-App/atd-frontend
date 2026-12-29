import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { apiGet, apiFetch, ApiError } from '../../lib/api'
import { MobileDashboardSkeleton, MobileErrorBlock } from '../app/shared/mobile-states'
import { HolidayMarkPrompt } from '../../components/HolidayMarkPrompt'
import { WorkspacePreparing } from '../../components/WorkspacePreparing'
import { useWarehouse } from '../../lib/warehouse'
import { adminQueryKey, adminScope } from '../../lib/android-ui'
import { MobileShell } from '../components/MobileShell'
import { NativeMoreSheet } from '../components/NativeMoreSheet'
import { MobileChromeProvider, useMobileChromeState } from '../integration/MobileChromeContext'
import { MobileRouteErrorBoundary } from '../integration/MobileRouteErrorBoundary'
import { NativeMobileAppProvider } from '../integration/NativeMobileAppProvider'
import { ADMIN_MORE_LINKS, ADMIN_TAB_NAV, adminActiveTab } from './adminMobileNav'
import { initialsFromUser } from '../lib/initials'
import { CompanySwitcher } from '../../components/CompanySwitcher'
import { useAndroidPush } from '../../lib/push-notifications'
import { PushPermissionNotice } from '../../components/PushPermissionNotice'
import { androidUi, RowLink } from '../ui/Android'
import { AttendanceDraftProvider } from '../../hooks/useAttendanceRegister'
import { Shield } from 'lucide-react'

function AdminMobileLayoutInner() {
  const { admin, adminToken } = useAuth()
  const {
    warehouses, activeWarehouseId, activeWarehouse, setActiveWarehouseId, loading: whLoading, error: whError, retry,
  } = useWarehouse()
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const chrome = useMobileChromeState()
  const android = androidUi()

  useEffect(() => {
    if (!android || !adminToken || location.pathname !== '/admin') return
    const preload = () => {
      void Promise.allSettled([
        import('../../pages/admin/settings/ProfilePage'),
        import('../../pages/admin/RequestsPage'),
        import('../../pages/admin/settings/SettingsHubPage'),
      ])
    }
    const id = window.requestIdleCallback?.(preload, { timeout: 1500 })
    return () => { if (id !== undefined) window.cancelIdleCallback(id) }
  }, [android, adminToken, location.pathname])

  useEffect(() => { setMoreOpen(false) }, [location.pathname])

  const pushStatus = useAndroidPush('admin', adminToken, admin?.company_id, admin?.id)

  const pendingQ = useQuery({
    queryKey: adminQueryKey(admin, 'admin-requests', 'pending', activeWarehouseId),
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ status: 'pending' })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      if (!android) return apiGet<{ requests: unknown[] }>(`/api/admin/requests?${qs}`, adminToken!)
      return apiFetch<{ requests: unknown[] }>(`/api/admin/requests?${qs}`, {
        token: adminToken!, signal, headers: { 'X-Company-Id': admin!.company_id! },
      })
    },
    enabled: !!adminToken && (!android || (!!activeWarehouse && !!admin?.company_id && admin.permissions?.includes('requests:view'))),
    refetchInterval: 90_000,
  })
  const pendingCount = pendingQ.data?.requests?.length ?? 0

  const isOnboarding = location.pathname.startsWith('/admin/onboarding')
  const needsOnboarding = !whLoading && warehouses.length === 0 && !whError
  const waiting = android && (whLoading || (!!whError && (!warehouses.length || whError instanceof ApiError && [401, 403].includes(whError.status))))
  const onboardShell = isOnboarding || (!android && whLoading) || needsOnboarding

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
    <NativeMobileAppProvider androidAdmin={android}>
      <MobileShell
        pagePath={android ? `${adminScope(admin)}:${activeWarehouseId}:${location.pathname}` : undefined}
        mode="app"
        appNav={waiting ? undefined : nav}
        showNav={!chrome.hideNav && !waiting}
        warehouse={whName}
        warehouseSelect={waiting ? undefined : <>{companySwitch}{warehouseSelect}</>}
        profileHref={waiting ? undefined : "/admin/settings/profile"}
        avatarLabel={initialsFromUser(admin?.display_name, admin?.email)}
        subPage={isSubChrome ? { title: chrome.title!, subtitle: chrome.subtitle } : undefined}
        onMoreTab={() => setMoreOpen(true)}
        moreTabActive={moreTabActive}
        moreOpen={android ? moreOpen : undefined}
      >
        <MobileRouteErrorBoundary label={location.pathname}>
          <PushPermissionNotice status={pushStatus} />
          {waiting ? (whError ? <MobileErrorBlock message="Could not load your workspace." onRetry={retry} /> : <MobileDashboardSkeleton />) :
            android ? <AttendanceDraftProvider><Outlet /></AttendanceDraftProvider> : <Outlet />}
        </MobileRouteErrorBoundary>
      </MobileShell>

      {moreOpen && (
        <AdminMoreSheet pending={pendingCount} showPlatform={Boolean(admin?.is_super_admin)} onClose={() => setMoreOpen(false)} />
      )}
      {!waiting && <HolidayMarkPrompt />}
    </NativeMobileAppProvider>
  )
}

function AdminMoreSheet({ pending, showPlatform, onClose }: { pending: number; showPlatform: boolean; onClose: () => void }) {
  return (
    <NativeMoreSheet onClose={onClose}>
      {showPlatform && (androidUi() ? (
        <RowLink to="/platform" icon={Shield} onClick={onClose}>Platform</RowLink>
      ) : (
        <NavLink to="/platform" className="m3-list-row m3-list-row--tap" onClick={onClose} style={{ textDecoration: 'none' }}>
          <Shield size={20} color="var(--m3-primary)" />
          <span style={{ flex: 1, fontWeight: 600 }}>Platform</span>
        </NavLink>
      ))}
      {ADMIN_MORE_LINKS.map(link => {
        const badge = link.to === '/admin/requests' ? pending : 0
        if (androidUi()) {
          return (
            <RowLink key={link.to} to={link.to} icon={link.icon} onClick={onClose}
              end={badge > 0 && <span className="at-badge">{badge}</span>}>
              {link.label}
            </RowLink>
          )
        }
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
    </NativeMoreSheet>
  )
}

export function AdminMobileLayout() {
  return (
    <MobileChromeProvider>
      <AdminMobileLayoutInner />
    </MobileChromeProvider>
  )
}
