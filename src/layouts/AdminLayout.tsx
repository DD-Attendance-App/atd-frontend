import { useEffect, useState } from 'react'
import {
  Building2, CalendarCheck, ClipboardList, FileSpreadsheet, IndianRupee,
  LayoutDashboard, LogOut, MoreHorizontal, Palette, Settings, Shield, Users, Wallet, X,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { apiGet } from '../lib/api'
import { AccountAvatar } from '../components/ui/AccountAvatar'
import { HolidayMarkPrompt } from '../components/HolidayMarkPrompt'
import { useModalNativeBack } from '../hooks/useModalNativeBack'
import { WorkspacePreparing } from '../components/WorkspacePreparing'
import { WarehouseProvider, useWarehouse } from '../lib/warehouse'
import { tenantQueryKey } from '../lib/tenant-query'
import { isNativeApp } from '../lib/platform'
import { adminScope, androidUi } from '../lib/android-ui'
import { useMobileShellUi } from '../mobile/integration/mobile-shell-ui'
import { AdminMobileLayout } from '../mobile/layouts/AdminMobileLayout'
import { CompanySwitcher } from '../components/CompanySwitcher'
import { AdminNotificationBell } from '../components/NotificationCenter'
import { PushStatusProvider } from '../lib/push-notifications'

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }

const NAV: NavItem[] = [
  { to: '/admin', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/admin/salary', label: 'Salary', icon: IndianRupee },
  { to: '/admin/employees', label: 'Employees', icon: Users },
  { to: '/admin/expenses', label: 'Expenses', icon: Wallet },
  { to: '/admin/requests', label: 'Requests', icon: ClipboardList },
  { to: '/admin/reports', label: 'Reports', icon: FileSpreadsheet },
]

const FOOTER: NavItem[] = [
  { to: '/admin/organization', label: 'Organization', icon: Building2 },
  { to: '/admin/appearance', label: 'Appearance', icon: Palette },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

const MORE: NavItem[] = [
  { to: '/admin/expenses', label: 'Expenses', icon: Wallet },
  { to: '/admin/requests', label: 'Requests', icon: ClipboardList },
  { to: '/admin/reports', label: 'Reports', icon: FileSpreadsheet },
  { to: '/admin/organization', label: 'Organization', icon: Building2 },
  { to: '/admin/appearance', label: 'Appearance', icon: Palette },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminLayout() {
  const { admin, adminToken } = useAuth()
  const mobileShell = useMobileShellUi()
  const tree = mobileShell ? (
    <WarehouseProvider key={androidUi() ? adminScope(admin) : undefined}>
      <AdminMobileLayout />
    </WarehouseProvider>
  ) : (
    <WarehouseProvider>
      <AdminLayoutInner />
    </WarehouseProvider>
  )
  return (
    <PushStatusProvider
      audience="admin"
      authToken={adminToken}
      companyId={admin?.company_id}
      recipient={admin?.id}
    >
      {tree}
    </PushStatusProvider>
  )
}

function AdminLayoutInner() {
  const { admin, adminToken, logout } = useAuth()
  const {
    warehouses, activeWarehouseId, activeWarehouse, setActiveWarehouseId, warehouseLabel, loading: whLoading,
  } = useWarehouse()
  const navigate = useNavigate()
  const location = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => { setMoreOpen(false) }, [location.pathname])
  useModalNativeBack(moreOpen, () => setMoreOpen(false))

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

  async function onLogout() {
    await logout()
    navigate('/')
  }

  function isActive(to: string, end?: boolean) {
    if (end) return location.pathname === to
    return location.pathname === to || location.pathname.startsWith(to + '/')
  }

  const moreActive = MORE.some(l => isActive(l.to, l.end))
  const whName = activeWarehouse?.name ?? 'Warehouse'
  const isOnboarding = location.pathname.startsWith('/admin/onboarding')
  const needsOnboarding = !whLoading && warehouses.length === 0
  const onboardShell = isOnboarding || whLoading || needsOnboarding

  if (onboardShell) {
    const holdRoutes = whLoading && !isOnboarding
    return (
      <div className="app-shell app-shell--onboard">
        {holdRoutes ? <WorkspacePreparing /> : <Outlet />}
      </div>
    )
  }

  const nativeShell = isNativeApp()

  return (
    <div className={`app-shell${nativeShell ? ' app-shell--native' : ''}`}>
      <header className="app-shell__top">
        <NavLink to="/admin" className="app-shell__brand" end>
          <div className="app-shell__brand-icon"><CalendarCheck size={16} /></div>
          <div>
            <div className="app-shell__brand-title">Attivro</div>
            {!nativeShell && <div className="app-shell__brand-sub">{whName}</div>}
          </div>
        </NavLink>
        <div className="app-shell__top-tools">
          <AdminNotificationBell />
          <CompanySwitcher className="desktop-only" compact />
          {warehouses.length > 0 && (
            <select
              aria-label="Warehouse"
              className="app-shell__wh-select"
              value={activeWarehouseId ?? ''}
              onChange={e => setActiveWarehouseId(e.target.value || null)}
            >
              {warehouses.map(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          )}
          <NavLink to="/admin/appearance" className="btn btn--ghost btn--sm app-shell__icon-btn desktop-only" aria-label="Appearance">
            <Palette size={16} />
          </NavLink>
          <NavLink to="/admin/settings" className="btn btn--ghost btn--sm app-shell__icon-btn desktop-only" aria-label="Settings">
            <Settings size={16} />
          </NavLink>
          <NavLink to="/admin/settings/profile" className="app-shell__account-btn mobile-only" aria-label="Account">
            <AccountAvatar name={admin?.display_name} email={admin?.email} />
          </NavLink>
          <button type="button" className="btn btn--danger btn--sm app-shell__logout-btn desktop-only" onClick={onLogout} aria-label="Log out">
            <LogOut size={16} />
            <span> Out</span>
          </button>
        </div>
      </header>

      <div className="app-shell__body">
        <aside className="app-shell__sidebar" aria-label="Admin sidebar">
          <NavLink to="/admin" className="app-shell__sidebar-brand" end>
            <div className="app-shell__brand-icon"><CalendarCheck size={16} /></div>
            <div className="app-shell__sidebar-brand-text">
              <div className="app-shell__brand-title">Attivro</div>
              <div className="app-shell__brand-sub">{warehouseLabel}</div>
            </div>
          </NavLink>
          {warehouses.length > 1 && (
            <div style={{ padding: '0 12px 10px' }}>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>WAREHOUSE</label>
              <select
                value={activeWarehouseId ?? ''}
                onChange={e => setActiveWarehouseId(e.target.value || null)}
                style={{
                  width: '100%', marginTop: 4, height: 36, fontSize: 13, fontWeight: 700,
                  borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panel)', color: 'var(--text)',
                }}
              >
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                ))}
              </select>
            </div>
          )}

          <nav className="app-shell__sidebar-nav">
            {admin?.is_super_admin && (
              <NavLink to="/platform" className="app-shell__side-link">
                <Shield size={18} />
                <span>Platform</span>
              </NavLink>
            )}
            {NAV.map(item => {
              const active = isActive(item.to, item.end)
              const badge = item.to === '/admin/requests' ? pendingCount : 0
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`app-shell__side-link${active ? ' is-active' : ''}`}
                  title={item.label}
                >
                  <span style={{ position: 'relative', display: 'inline-flex' }}>
                    <item.icon size={20} strokeWidth={active ? 2.4 : 1.8} />
                    {badge > 0 && (
                      <span className="app-shell__badge" style={{ top: -6, right: -10 }}>
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="app-shell__sidebar-footer">
            {FOOTER.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={`app-shell__side-link${isActive(item.to) ? ' is-active' : ''}`}
                title={item.label}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            ))}
            <button type="button" className="app-shell__side-link" title="Log out" onClick={onLogout}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', width: '100%' }}>
              <LogOut size={20} color="#EF4444" />
              <span style={{ color: '#EF4444' }}>Log out</span>
            </button>
          </div>
        </aside>

        <main className="app-shell__content">
          <div key={location.pathname} className="page-view">
            <Outlet />
          </div>
        </main>
      </div>

      {moreOpen && (
        <div className="more-sheet" role="dialog" aria-label="More">
          <button type="button" className="more-sheet__backdrop" aria-label="Close" onClick={() => setMoreOpen(false)} />
          <div className="more-sheet__panel">
            <div className="more-sheet__head">
              <span>More</span>
              <button type="button" className="btn btn--ghost" style={{ width: 36, height: 36, padding: 0 }}
                onClick={() => setMoreOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="more-sheet__grid">
              {MORE.map(item => {
                const itemBadge = item.to === '/admin/requests' ? pendingCount : 0
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`more-sheet__item${isActive(item.to) ? ' is-active' : ''}${itemBadge > 0 ? ' more-sheet__item--alert' : ''}`}
                    onClick={() => setMoreOpen(false)}
                  >
                    <span className="more-sheet__item-icon">
                      <item.icon size={20} />
                      {itemBadge > 0 && (
                        <span className="app-shell__badge more-sheet__item-badge">
                          {itemBadge > 99 ? '99+' : itemBadge}
                        </span>
                      )}
                    </span>
                    {item.label}
                  </NavLink>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <nav className="app-shell__bottom" aria-label="Admin navigation">
        {NAV.slice(0, 4).map(item => {
          const active = isActive(item.to, item.end)
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={`app-shell__tab${active ? ' is-active' : ''}`}
              aria-label={item.label}
            >
              <item.icon size={21} strokeWidth={active ? 2.5 : 1.8} />
              {item.label}
            </NavLink>
          )
        })}
        <button
          type="button"
          className={`app-shell__tab${moreActive || moreOpen ? ' is-active' : ''}`}
          onClick={() => setMoreOpen(v => !v)}
          aria-expanded={moreOpen}
        >
          <span style={{ position: 'relative' }}>
            <MoreHorizontal size={21} strokeWidth={moreActive || moreOpen ? 2.5 : 1.8} />
            {pendingCount > 0 && (
              <span className="app-shell__badge">{pendingCount > 99 ? '99+' : pendingCount}</span>
            )}
          </span>
          More
        </button>
      </nav>

      {/* keep admin email available for a11y without crowding sidebar brand on mobile */}
      <span className="sr-only">{admin?.email}</span>
      <HolidayMarkPrompt />
    </div>
  )
}
