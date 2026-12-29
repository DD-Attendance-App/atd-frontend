import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { AlertCircle, Check, ChevronRight, Search, X, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { androidUi } from '../../lib/android-ui'
export { androidUi }

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: React.Ref<HTMLButtonElement>
  icon?: LucideIcon
  tone?: 'primary' | 'soft' | 'plain' | 'danger'
}

export function Action({ icon: Icon, tone = 'soft', className = '', children, ...props }: ButtonProps) {
  return (
    <button type="button" className={`at-action at-${tone} ${className}`} {...props}>
      {Icon && <Icon size={19} aria-hidden />}
      {children}
    </button>
  )
}

export function IconAction({ label, ...props }: ButtonProps & { label: string }) {
  return <Action tone="plain" {...props} className="at-icon-action" aria-label={label} />
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`at-card ${className}`}>{children}</div>
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="at-section">
      <div className="at-section-top"><h2>{title}</h2>{aside}</div>
      {children}
    </section>
  )
}

export function Identity({ name, detail }: { name: string; detail: ReactNode }) {
  return (
    <span className="at-identity">
      <span className="at-initials" aria-hidden>{name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()}</span>
      <span className="at-copy"><strong>{name}</strong><small>{detail}</small></span>
    </span>
  )
}

export function RowLink({ to, icon: Icon, children, onClick, end }: {
  to: string; icon?: LucideIcon; children: ReactNode; onClick?: () => void; end?: ReactNode
}) {
  return (
    <Link className="at-row" to={to} onClick={onClick}>
      {Icon && <span className="at-tile"><Icon size={20} aria-hidden /></span>}
      <span className="at-copy">{children}</span>
      {end}
      <ChevronRight className="at-muted" size={18} aria-hidden />
    </Link>
  )
}

export function SearchField({ value, onChange, placeholder, trailing }: {
  value: string; onChange: (s: string) => void; placeholder: string; trailing?: ReactNode
}) {
  return (
    <div className="at-search">
      <Search size={19} aria-hidden />
      <input type="search" placeholder={placeholder} aria-label={placeholder} value={value} onChange={e => onChange(e.target.value)} />
      {value && <IconAction icon={X} label="Clear search" onClick={() => onChange('')} />}
      {trailing}
    </div>
  )
}

export function Choice({ active, children, onClick, disabled }: {
  active: boolean; children: ReactNode; onClick: () => void; disabled?: boolean
}) {
  return (
    <button type="button" className="at-row" aria-pressed={active} onClick={onClick} disabled={disabled}>
      <span className="at-copy">{children}</span>
      {active && <Check size={19} aria-hidden />}
    </button>
  )
}

export function Notice({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="at-notice">
      <AlertCircle size={18} aria-hidden /><span>{message}</span>
      {retry && <Action tone="plain" onClick={retry}>Retry</Action>}
    </div>
  )
}

export function feedback() {
  if (androidUi() && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
      document.documentElement.dataset.motion !== 'reduced') {
    navigator.vibrate?.(10)
  }
}

// Keep long lists inexpensive to mount. Search and batch operations still use
// the full result, including rows that have not yet been painted.
export function Rows<T>({ items, render }: { items: T[]; render: (item: T) => ReactNode }) {
  const [count, setCount] = useState(40)
  const next = useRef<HTMLButtonElement>(null)
  const more = androidUi() && count < items.length
  useEffect(() => {
    if (!more || !next.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setCount(n => n + 40)
    }, { rootMargin: '320px' })
    observer.observe(next.current)
    return () => observer.disconnect()
  }, [more, count])
  return (
    <>
      {(more ? items.slice(0, count) : items).map(render)}
      {more && <Action ref={next} tone="plain" onClick={() => setCount(n => n + 40)}>Show more</Action>}
    </>
  )
}
