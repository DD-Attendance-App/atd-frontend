import type { CSSProperties, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function PageSticky({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`page-sticky ${className}`.trim()}>{children}</div>
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  className = '',
}: {
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={`page-head ${className}`.trim()}>
      <div className="page-head__main">
        {eyebrow ? <p className="page-head__eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {subtitle ? <p className="page-head__sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-head__actions">{actions}</div> : null}
    </div>
  )
}

export function PageStack({
  children,
  className = '',
  variant = 'default',
  style,
}: {
  children: ReactNode
  className?: string
  variant?: 'default' | 'auth' | 'platform'
  style?: CSSProperties
}) {
  const v = variant === 'default' ? '' : ` page-stack--${variant}`
  return <div className={`page-stack${v} ${className}`.trim()} style={style}>{children}</div>
}

export function Alert({
  variant = 'info',
  children,
  className = '',
}: {
  variant?: 'danger' | 'ok' | 'warn' | 'info'
  children: ReactNode
  className?: string
}) {
  return <div className={`alert alert--${variant} ${className}`.trim()} role="alert">{children}</div>
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      {Icon ? (
        <div className="empty-state__icon" aria-hidden>
          <Icon size={26} strokeWidth={1.6} />
        </div>
      ) : null}
      <h3 className="empty-state__title">{title}</h3>
      {description ? <p className="empty-state__desc">{description}</p> : null}
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  )
}

export function Spinner({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      className={`spinner ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden
    />
  )
}

export function LoadingState({
  label = 'Loading…',
  rows = 4,
}: {
  label?: string
  rows?: number
}) {
  return (
    <div className="loading-state" role="status" aria-live="polite" aria-label={label}>
      <div className="loading-state__pulse">
        <Spinner size={22} />
        <span>{label}</span>
      </div>
      <div className="skeleton-stack">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="skeleton skeleton--row"
            style={{ animationDelay: `${i * 70}ms`, opacity: 1 - i * 0.12 }}
          />
        ))}
      </div>
    </div>
  )
}

export function Skeleton({
  height = 56,
  className = '',
  style,
}: {
  height?: number | string
  className?: string
  style?: CSSProperties
}) {
  return (
    <div
      className={`skeleton ${className}`.trim()}
      style={{ height, ...style }}
      aria-hidden
    />
  )
}

export function ProcessOverlay({
  show,
  label = 'Working…',
}: {
  show: boolean
  label?: string
}) {
  if (!show) return null
  return (
    <div className="process-overlay" role="status" aria-live="polite">
      <div className="process-overlay__card glass-card">
        <Spinner size={24} />
        <span>{label}</span>
      </div>
    </div>
  )
}

export function GlassPanel({
  children,
  className = '',
  padding = true,
}: {
  children: ReactNode
  className?: string
  padding?: boolean
}) {
  return (
    <div className={`glass-card panel-surface ${padding ? 'panel-surface--pad' : ''} ${className}`.trim()}>
      {children}
    </div>
  )
}