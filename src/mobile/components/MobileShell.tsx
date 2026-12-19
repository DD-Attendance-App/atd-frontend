import type { ReactNode } from 'react'
import {
  Building2, CalendarCheck, CalendarDays, ChevronLeft, Home, IndianRupee,
  LayoutDashboard, LayoutGrid, MoreHorizontal, Shield, Users,
} from 'lucide-react'

export type MobileNavPreset = 'admin' | 'platform' | 'employee'
export type AdminNavId = 'home' | 'attendance' | 'salary' | 'employees' | 'more'
export type PlatformNavId = 'overview' | 'companies' | 'users' | 'more'
export type EmployeeNavId = 'home' | 'attendance' | 'salary' | 'more'

type NavItem = { id: string; label: string; icon: typeof LayoutGrid }

const ADMIN_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: LayoutGrid },
  { id: 'attendance', label: 'Attendance', icon: CalendarDays },
  { id: 'salary', label: 'Salary', icon: IndianRupee },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'more', label: 'More', icon: MoreHorizontal },
]

const PLATFORM_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'companies', label: 'Companies', icon: Building2 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'more', label: 'More', icon: MoreHorizontal },
]

const EMPLOYEE_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'attendance', label: 'Attendance', icon: CalendarDays },
  { id: 'salary', label: 'Salary', icon: IndianRupee },
  { id: 'more', label: 'More', icon: MoreHorizontal },
]

type ShellProps = {
  children: ReactNode
  navPreset?: MobileNavPreset
  activeNav?: string
  showNav?: boolean
  warehouse?: string
  stickyFooter?: ReactNode
  headerVariant?: 'tenant' | 'platform' | 'employee'
  avatarLabel?: string
  /** Sub-page: back + title bar */
  subPage?: { title: string; subtitle?: string }
}

export function MobileShell({
  children,
  navPreset = 'admin',
  activeNav = 'home',
  showNav = true,
  warehouse = 'Head Office (HQ)',
  stickyFooter,
  subPage,
  headerVariant = 'tenant',
  avatarLabel = 'GS',
}: ShellProps) {
  const nav =
    navPreset === 'platform' ? PLATFORM_NAV : navPreset === 'employee' ? EMPLOYEE_NAV : ADMIN_NAV

  return (
  <>
    <div className="m3-status-bar" aria-hidden>
      <span>11:24</span>
      <span>LTE · 84%</span>
    </div>
    <header className={`m3-app-bar${subPage ? ' m3-app-bar--sub' : ''}`}>
      {subPage ? (
        <>
          <div className="m3-app-bar__row">
            <button type="button" className="m3-app-bar__back" aria-label="Back">
              <ChevronLeft size={22} />
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 className="m3-app-bar__screen-title">{subPage.title}</h1>
              {subPage.subtitle && <p className="m3-app-bar__sub">{subPage.subtitle}</p>}
            </div>
          </div>
        </>
      ) : headerVariant === 'platform' ? (
        <>
          <div className="m3-logo m3-logo--platform" aria-hidden>
            <Shield size={18} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span className="m3-app-bar__title">Platform</span>
            <p className="m3-app-bar__sub" style={{ marginTop: 2 }}>Super admin</p>
          </div>
          <div className="m3-avatar">{avatarLabel}</div>
        </>
      ) : headerVariant === 'employee' ? (
        <>
          <div className="m3-logo" aria-hidden>
            <CalendarCheck size={18} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span className="m3-app-bar__title">Attivro</span>
            <p className="m3-app-bar__sub" style={{ marginTop: 2 }}>{warehouse}</p>
          </div>
          <div className="m3-avatar">{avatarLabel}</div>
        </>
      ) : (
        <>
          <div className="m3-logo" aria-hidden>
            <CalendarCheck size={18} />
          </div>
          <span className="m3-app-bar__title">Attivro</span>
          <span className="m3-wh-chip" title={warehouse}>{warehouse}</span>
          <div className="m3-avatar">{avatarLabel}</div>
        </>
      )}
    </header>
    <div className="m3-body">{children}</div>
    {stickyFooter && <div className="m3-sticky-foot">{stickyFooter}</div>}
    {showNav && (
      <nav className="m3-bottom-nav" aria-label="Main">
        {nav.map(item => (
          <button
            key={item.id}
            type="button"
            className={`m3-nav-btn${activeNav === item.id ? ' is-active' : ''}`}
          >
            <span className="m3-nav-btn__icon">
              <item.icon size={22} strokeWidth={activeNav === item.id ? 2.4 : 1.8} />
            </span>
            {item.label}
          </button>
        ))}
      </nav>
    )}
    <div className="m3-gesture-bar" aria-hidden />
  </>
  )
}

export function MobileAuthShell({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="m3-status-bar" aria-hidden>
        <span>11:24</span>
        <span>LTE · 84%</span>
      </div>
      <div className="m3-body m3-body--auth">{children}</div>
      <div className="m3-gesture-bar" aria-hidden />
    </>
  )
}

export function MobileAuthBrand({ compact }: { compact?: boolean }) {
  return (
    <div className="m3-auth-brand" style={{ marginBottom: compact ? 12 : 20 }}>
      <div className="m3-logo m3-auth-brand__mark" aria-hidden>
        <CalendarCheck size={compact ? 22 : 26} />
      </div>
      <div className="m3-auth-brand__title">Attivro</div>
      <p className="m3-auth-brand__tag">Workforce management for modern teams</p>
    </div>
  )
}
