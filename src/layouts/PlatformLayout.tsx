import {
  Building2, ClipboardList, FileKey2, LayoutDashboard, LogOut, ScrollText, Settings, Shield, Users,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useMobileShellUi } from '../mobile/integration/mobile-shell-ui'
import { PlatformMobileLayout } from '../mobile/layouts/PlatformMobileLayout'
import { PlatformMfaGate } from '../pages/platform/PlatformMfaGate'
import { PushStatusProvider } from '../lib/push-notifications'

const NAV = [
  { to: '/platform', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/platform/companies', label: 'Companies', icon: Building2 },
  { to: '/platform/users', label: 'Users', icon: Users },
  { to: '/platform/plans', label: 'Plans', icon: FileKey2 },
  { to: '/platform/permissions', label: 'Permissions', icon: Shield },
  { to: '/platform/audit', label: 'Audit logs', icon: ScrollText },
  { to: '/platform/settings', label: 'Settings', icon: Settings },
]

export function PlatformLayout() {
  const { admin, adminToken } = useAuth()
  const mobileShell = useMobileShellUi()
  const tree = mobileShell ? <PlatformMobileLayout /> : <PlatformLayoutDesktop />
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

function PlatformLayoutDesktop() {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function onLogout() {
    await logout()
    navigate('/')
  }

  function isActive(to: string, end?: boolean) {
    if (end) return location.pathname === to
    return location.pathname === to || location.pathname.startsWith(to + '/')
  }

  return (
    <div className="app-shell app-shell--platform">
      <header className="app-shell__top">
        <NavLink to="/platform" className="app-shell__brand" end>
          <div className="app-shell__brand-icon platform-mark">
            <Shield size={16} />
          </div>
          <div>
            <div className="app-shell__brand-title">Platform</div>
            <div className="app-shell__brand-sub">Super admin</div>
          </div>
        </NavLink>
        <div className="app-shell__top-tools">
          <NavLink to="/admin" className="btn btn--ghost btn--sm">
            <ClipboardList size={16} />
            <span className="desktop-only"> Admin app</span>
          </NavLink>
          <button type="button" className="btn btn--danger btn--sm app-shell__logout-btn" onClick={onLogout}>
            <LogOut size={16} />
            <span className="desktop-only"> Out</span>
          </button>
        </div>
      </header>

      <nav className="platform-tabs mobile-only" aria-label="Platform sections">
        {NAV.map(item => {
          const active = isActive(item.to, item.end)
          return (
            <NavLink key={item.to} to={item.to} end={item.end} className={active ? 'is-active' : ''}>
              {item.label}
            </NavLink>
          )
        })}
      </nav>

      <div className="app-shell__body">
        <aside className="app-shell__sidebar desktop-only" aria-label="Platform navigation">
          <div className="platform-sidebar-head">
            <div className="platform-mark platform-mark--lg">
              <Shield size={18} />
            </div>
            <div>
              <div className="app-shell__brand-title">Attivro</div>
              <div className="app-shell__brand-sub">{admin?.email ?? 'Platform console'}</div>
            </div>
          </div>
          <nav className="app-shell__sidebar-nav">
            {NAV.map(item => {
              const active = isActive(item.to, item.end)
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={`app-shell__side-link${active ? ' is-active' : ''}`}
                >
                  <item.icon size={20} strokeWidth={active ? 2.4 : 1.8} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </aside>

        <main className="app-shell__content">
          <div key={location.pathname} className="page-view">
            <PlatformMfaGate>
              <Outlet />
            </PlatformMfaGate>
          </div>
        </main>
      </div>
    </div>
  )
}