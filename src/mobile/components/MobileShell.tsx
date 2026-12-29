import type { LucideIcon } from 'lucide-react'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { MobileChromeStickySlot } from '../integration/MobileChromeContext'
import {
  Building2, CalendarCheck, CalendarDays, ChevronLeft, Home, IndianRupee,
  LayoutDashboard, LayoutGrid, MoreHorizontal, Shield, Users,
} from 'lucide-react'

export type MobileNavPreset = 'admin' | 'platform' | 'employee'
export type AdminNavId = 'home' | 'attendance' | 'salary' | 'employees' | 'more'
export type PlatformNavId = 'overview' | 'companies' | 'users' | 'more'
export type EmployeeNavId = 'home' | 'attendance' | 'salary' | 'more'

type NavItem = { id: string; label: string; icon: LucideIcon }
export type AppNavItem = NavItem & { to: string; end?: boolean; badge?: number; action?: 'more' }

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
  mode?: 'prototype' | 'app'
  pagePath?: string
  navPreset?: MobileNavPreset
  appNav?: AppNavItem[]
  activeNav?: string
  showNav?: boolean
  warehouse?: string
  warehouseSelect?: ReactNode
  profileHref?: string
  stickyFooter?: ReactNode
  headerVariant?: 'tenant' | 'platform' | 'employee'
  avatarLabel?: string
  onBack?: () => void
  onMoreTab?: () => void
  moreTabActive?: boolean
  moreOpen?: boolean
  /** Sub-page: back + title bar */
  subPage?: { title: string; subtitle?: string }
}

export function MobileShell({
  children,
  mode = 'prototype',
  pagePath,
  navPreset = 'admin',
  appNav,
  activeNav = 'home',
  showNav = true,
  warehouse = 'Head Office (HQ)',
  warehouseSelect,
  profileHref,
  stickyFooter,
  subPage,
  headerVariant = 'tenant',
  avatarLabel = 'GS',
  onBack,
  onMoreTab,
  moreTabActive,
  moreOpen,
}: ShellProps) {
  const navigate = useNavigate()
  const body = useRef<HTMLDivElement>(null)
  const positions = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const scroller = body.current
    if (!pagePath || !scroller) return
    const saved = positions.current.get(pagePath) ?? 0
    scroller.scrollTop = saved
    // A lazy route may initially show a short skeleton.
    const observer = saved > scroller.scrollTop ? new MutationObserver(() => {
      scroller.scrollTop = saved
      if (scroller.scrollTop >= saved) observer?.disconnect()
    }) : undefined
    observer?.observe(scroller, { childList: true, subtree: true })
    const stop = () => observer?.disconnect()
    scroller.addEventListener('pointerdown', stop, { once: true })
    return () => {
      positions.current.set(pagePath, scroller.scrollTop)
      observer?.disconnect()
      scroller.removeEventListener('pointerdown', stop)
    }
  }, [pagePath])
  const presetNav =
    navPreset === 'platform' ? PLATFORM_NAV : navPreset === 'employee' ? EMPLOYEE_NAV : ADMIN_NAV
  const isApp = mode === 'app'

  return (
  <>
    {!isApp && (
      <div className="m3-status-bar" aria-hidden>
        <span>11:24</span>
        <span>LTE · 84%</span>
      </div>
    )}
    <header className={`m3-app-bar${subPage ? ' m3-app-bar--sub' : ''}`}>
      {subPage ? (
        <>
          <div className="m3-app-bar__row">
            <button
              type="button"
              className="m3-app-bar__back"
              aria-label="Back"
              onClick={() => (onBack ? onBack() : navigate(-1))}
            >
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
          {profileHref ? (
            <NavLink to={profileHref} className="m3-avatar" aria-label="Account">{avatarLabel}</NavLink>
          ) : (
            <div className="m3-avatar">{avatarLabel}</div>
          )}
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
          {profileHref ? (
            <NavLink to={profileHref} className="m3-avatar" aria-label="Account">{avatarLabel}</NavLink>
          ) : (
            <div className="m3-avatar">{avatarLabel}</div>
          )}
        </>
      ) : (
        <>
          <div className="m3-logo" aria-hidden>
            <CalendarCheck size={18} />
          </div>
          <span className="m3-app-bar__title">Attivro</span>
          {warehouseSelect ?? (
            <span className="m3-wh-chip" title={warehouse}>{warehouse}</span>
          )}
          {profileHref ? (
            <NavLink to={profileHref} className="m3-avatar" aria-label="Account">{avatarLabel}</NavLink>
          ) : (
            <div className="m3-avatar">{avatarLabel}</div>
          )}
        </>
      )}
    </header>
    <div ref={body} className="m3-body">{children}</div>
    {stickyFooter ? <div className="m3-sticky-foot">{stickyFooter}</div> : null}
    {/* App layouts publish footers via MobileChrome sticky store (not React state). */}
    {isApp && !stickyFooter ? <MobileChromeStickySlot /> : null}
    {showNav && appNav && (
      <nav className="m3-bottom-nav" aria-label="Main">
        {appNav.map(item => {
          const badgeEl = (item.badge ?? 0) > 0 ? (
            <span
              style={{
                position: 'absolute', top: -2, right: 4, fontSize: 9, fontWeight: 800,
                background: 'var(--m3-warn)', color: '#000', borderRadius: 999, padding: '1px 4px',
              }}
            >
              {item.badge! > 99 ? '99+' : item.badge}
            </span>
          ) : null
          if (item.action === 'more' && onMoreTab) {
            return (
              <button
                key={item.id}
                type="button"
                className={`m3-nav-btn${moreTabActive ? ' is-active' : ''}`}
                aria-expanded={moreOpen}
                onClick={onMoreTab}
              >
                <span className="m3-nav-btn__icon" style={{ position: 'relative' }}>
                  <item.icon size={22} strokeWidth={moreTabActive ? 2.4 : 1.8} />
                  {badgeEl}
                </span>
                {item.label}
              </button>
            )
          }
          return (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `m3-nav-btn${isActive ? ' is-active' : ''}`}
            >
              <span className="m3-nav-btn__icon" style={{ position: 'relative' }}>
                <item.icon size={22} strokeWidth={2} />
                {badgeEl}
              </span>
              {item.label}
            </NavLink>
          )
        })}
      </nav>
    )}
    {showNav && !appNav && (
      <nav className="m3-bottom-nav" aria-label="Main">
        {presetNav.map(item => (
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
    {!isApp && <div className="m3-gesture-bar" aria-hidden />}
  </>
  )
}

export function MobileAuthShell({ children, mode = 'prototype' }: { children: ReactNode; mode?: 'prototype' | 'app' }) {
  return (
    <>
      {mode !== 'app' && (
        <div className="m3-status-bar" aria-hidden>
          <span>11:24</span>
          <span>LTE · 84%</span>
        </div>
      )}
      <div className="m3-body m3-body--auth">{children}</div>
      {mode !== 'app' && <div className="m3-gesture-bar" aria-hidden />}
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
