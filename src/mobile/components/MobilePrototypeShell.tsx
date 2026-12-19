import type { ReactNode } from 'react'
import {
  CalendarCheck, CalendarDays, IndianRupee, LayoutGrid, MoreHorizontal, Users,
} from 'lucide-react'

const NAV = [
  { id: 'home', label: 'Home', icon: LayoutGrid },
  { id: 'attendance', label: 'Attendance', icon: CalendarDays },
  { id: 'salary', label: 'Salary', icon: IndianRupee },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'more', label: 'More', icon: MoreHorizontal },
] as const

type Props = {
  children: ReactNode
  activeNav?: typeof NAV[number]['id']
  title?: string
  subtitle?: string
  showShell?: boolean
}

export function MobilePrototypeShell({
  children,
  activeNav = 'home',
  title,
  subtitle,
  showShell = true,
}: Props) {
  if (!showShell) {
    return <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>{children}</div>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', maxHeight: '100dvh' }}>
      <header className="m3-top-bar">
        <div className="m3-top-bar__logo" aria-hidden>
          <CalendarCheck size={18} />
        </div>
        <span className="m3-top-bar__title">Attivro</span>
        <span className="m3-top-bar__wh">Head Office (HQ)</span>
        <div className="m3-avatar">GS</div>
      </header>
      <div className="m3-scroll">
        {title && <h1 className="m3-screen-title">{title}</h1>}
        {subtitle && <p className="m3-screen-sub">{subtitle}</p>}
        {children}
      </div>
      <nav className="m3-bottom-nav" aria-label="Main">
        {NAV.map(item => (
          <button
            key={item.id}
            type="button"
            className={`m3-nav-item${activeNav === item.id ? ' is-active' : ''}`}
          >
            <item.icon size={22} strokeWidth={activeNav === item.id ? 2.4 : 1.8} />
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export function MobileLoginShell({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        padding: `calc(env(safe-area-inset-top, 0px) + 24px) 16px calc(env(safe-area-inset-bottom, 0px) + 16px)`,
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div
          className="m3-top-bar__logo"
          style={{ margin: '0 auto 10px', width: 48, height: 48, borderRadius: 14 }}
          aria-hidden
        >
          <CalendarCheck size={26} />
        </div>
        <div style={{ fontWeight: 900, fontSize: '1.25rem' }}>Attivro</div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--m3-on-surface-variant)', marginTop: 4 }}>
          Smart workforce management
        </p>
      </div>
      {children}
    </div>
  )
}