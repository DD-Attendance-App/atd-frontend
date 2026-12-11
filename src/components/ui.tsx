import type { CSSProperties, ReactNode } from 'react'

export function PageSticky({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`page-sticky ${className}`.trim()}>{children}</div>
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
      <div className="process-overlay__card">
        <Spinner size={24} />
        <span>{label}</span>
      </div>
    </div>
  )
}
