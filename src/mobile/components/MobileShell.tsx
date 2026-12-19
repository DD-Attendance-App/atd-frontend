import type { ReactNode } from 'react'
import {
  CalendarCheck, CalendarDays, ChevronLeft, IndianRupee, LayoutGrid, MoreHorizontal, Users,
} from 'lucide-react'

export type MobileNavId = 'home' | 'attendance' | 'salary' | 'employees' | 'more'

const NAV: { id: MobileNavId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'home', label: 'Home', icon: LayoutGrid },
  { id: 'attendance', label: 'Attendance', icon: CalendarDays },
  { id: 'salary', label: 'Salary', icon: IndianRupee },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'more', label: 'More', icon: MoreHorizontal },
]

type ShellProps = {
  children: ReactNode
  activeNav?: MobileNavId
  showNav?: boolean
  warehouse?: string
  stickyFooter?: ReactNode
  /** Sub-page: back + title bar */
  subPage?: { title: string; subtitle?: string }
}

export function MobileShell({
  children,
  activeNav = 'home',
  showNav = true,
  warehouse = 'Head Office (HQ)',
  stickyFooter,
  subPage,
}: ShellProps) {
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
      ) : (
        <>
          <div className="m3-logo" aria-hidden>
            <CalendarCheck size={18} />
          </div>
          <span className="m3-app-bar__title">Attivro</span>
          <span className="m3-wh-chip" title={warehouse}>{warehouse}</span>
          <div className="m3-avatar">GS</div>
        </>
      )}
    </header>
    <div className="m3-body">{children}</div>
    {stickyFooter && <div className="m3-sticky-foot">{stickyFooter}</div>}
    {showNav && (
      <nav className="m3-bottom-nav" aria-label="Main">
        {NAV.map(item => (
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

export function MobileAuthBrand() {
  return (
    <div style={{ textAlign: 'center', marginBottom: 20 }}>
      <div className="m3-logo" style={{ width: 52, height: 52, margin: '0 auto 10px', borderRadius: 14 }}>
        <CalendarCheck size={26} />
      </div>
      <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>Attivro</div>
      <p style={{ margin: '4px 0 0', fontSize: 'var(--m3-caption)', color: 'var(--m3-text-muted)' }}>
        Smart workforce management
      </p>
    </div>
  )
}