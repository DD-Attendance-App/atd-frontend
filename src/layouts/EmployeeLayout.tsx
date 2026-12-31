import {
  CalendarCheck, CalendarDays, ClipboardList, Home, IndianRupee, LogOut, Settings, Wallet,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { AccountAvatar } from '../components/ui/AccountAvatar'
import { EmployeeNotificationBell } from '../components/NotificationCenter'
import { useNativeSystemBars } from '../hooks/useNativeSystemBars'
import { isNativeApp } from '../lib/platform'
import { PushStatusProvider } from '../lib/push-notifications'
import { useMobileShellUi } from '../mobile/integration/mobile-shell-ui'
import { EmployeeMobileLayout } from '../mobile/layouts/EmployeeMobileLayout'

const NAV = [
  { to: '/employee', label: 'Home', icon: Home, end: true },
  { to: '/employee/attendance', label: 'Attendance', icon: CalendarDays },
  { to: '/employee/salary', label: 'Salary', icon: IndianRupee },
  { to: '/employee/expenses', label: 'Expenses', icon: Wallet },
  { to: '/employee/requests', label: 'Requests', icon: ClipboardList },
]

export function EmployeeLayout() {
  const { employee, empToken } = useAuth()
  const mobileShell = useMobileShellUi()
  return (
    <PushStatusProvider
      audience="employee"
      authToken={empToken}
      companyId={employee?.company_id}
      recipient={employee?.id}
    >
      {mobileShell ? <EmployeeMobileLayout /> : <EmployeeLayoutDesktop />}
    </PushStatusProvider>
  )
}

function EmployeeLayoutDesktop() {
  const { employee, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  useNativeSystemBars('on-dark-surface')

  async function onLogout() {
    await logout()
    navigate('/')
  }

  function isActive(to: string, end?: boolean) {
    if (end) return location.pathname === to
    return location.pathname === to || location.pathname.startsWith(to + '/')
  }

  const nativeShell = isNativeApp()

  return (
    <div className={`app-shell app-shell--employee${nativeShell ? ' app-shell--native' : ''}`}>
      <header className="app-shell__top emp-topbar">
        <NavLink to="/employee" className="app-shell__brand" end>
          <div className="app-shell__brand-icon"><CalendarCheck size={16} /></div>
          <div>
            <div className="app-shell__brand-title">My Attendance</div>
            <div className="app-shell__brand-sub">Employee portal</div>
          </div>
        </NavLink>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <EmployeeNotificationBell />
          <NavLink to="/employee/settings" className="app-shell__account-btn mobile-only" aria-label="Settings">
            <AccountAvatar name={employee?.name} />
          </NavLink>
          <NavLink to="/employee/settings" className="btn btn--ghost btn--sm app-shell__icon-btn desktop-only" aria-label="Settings">
            <Settings size={16} />
          </NavLink>
        </div>
      </header>

      <div className="app-shell__body">
        <aside className="app-shell__sidebar" aria-label="Employee sidebar">
          <NavLink to="/employee" className="app-shell__sidebar-brand" end>
            <div className="app-shell__brand-icon"><CalendarCheck size={16} /></div>
            <div className="app-shell__sidebar-brand-text">
              <div className="app-shell__brand-title">My Attendance</div>
              <div className="app-shell__brand-sub">Employee portal</div>
            </div>
          </NavLink>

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
                  <item.icon size={18} strokeWidth={active ? 2.4 : 1.8} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="app-shell__sidebar-footer">
            <NavLink
              to="/employee/settings"
              className={`app-shell__side-link${isActive('/employee/settings') ? ' is-active' : ''}`}
            >
              <Settings size={18} />
              <span>Settings</span>
            </NavLink>
            <div className="emp-sidebar-user">
              <div className="emp-sidebar-user__name">{employee?.name}</div>
              <div className="emp-sidebar-user__code">{employee?.emp_code}</div>
            </div>
            <button type="button" className="app-shell__side-link emp-logout-link" onClick={onLogout}>
              <LogOut size={18} />
              <span>Log out</span>
            </button>
          </div>
        </aside>

        <main className="app-shell__content emp-content">
          <div key={location.pathname} className="page-view">
            <Outlet />
          </div>
        </main>
      </div>

      <nav className="app-shell__bottom" aria-label="Employee navigation">
        {NAV.map(item => {
          const active = isActive(item.to, item.end)
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={`app-shell__tab${active ? ' is-active' : ''}`}
              aria-label={item.label}
            >
              <item.icon size={20} strokeWidth={active ? 2.5 : 1.8} />
              {item.label}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
