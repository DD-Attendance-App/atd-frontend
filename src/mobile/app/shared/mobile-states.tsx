import { CalendarCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  connectionStatusCopy,
  type BackendConnectionState,
} from '../../../lib/backend-connection'
import { M3Div, M3Muted } from '../../components/ui-helpers'

export function MobileLoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <M3Div key={i} className="m3-skeleton" style={{ height: i === 0 ? 20 : 56, width: i === 0 ? '55%' : '100%', marginBottom: 8, borderRadius: 10 }} />
      ))}
    </>
  )
}

/** Realistic dashboard-shaped skeleton for normal page data loading. */
export function MobileDashboardSkeleton() {
  return (
    <div data-testid="mobile-dashboard-skeleton" aria-busy="true" aria-label="Loading">
      <M3Div className="m3-skeleton" style={{ height: 14, width: '40%', marginBottom: 8, borderRadius: 8 }} />
      <M3Div className="m3-skeleton" style={{ height: 28, width: '70%', marginBottom: 12, borderRadius: 8 }} />
      <M3Div className="m3-skeleton" style={{ height: 120, width: '100%', marginBottom: 12, borderRadius: 16 }} />
      <M3Div className="m3-skeleton" style={{ height: 88, width: '100%', marginBottom: 12, borderRadius: 16 }} />
      <M3Div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        <M3Div className="m3-skeleton" style={{ height: 72, borderRadius: 12 }} />
        <M3Div className="m3-skeleton" style={{ height: 72, borderRadius: 12 }} />
        <M3Div className="m3-skeleton" style={{ height: 72, borderRadius: 12 }} />
      </M3Div>
    </div>
  )
}

export function MobileErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <M3Div className="m3-surface-card" style={{ borderColor: 'var(--m3-error)' }}>
      <M3Div style={{ fontWeight: 800, marginBottom: 6 }}>Something went wrong</M3Div>
      <M3Muted>{message}</M3Muted>
      {onRetry && (
        <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 12 }} onClick={onRetry}>
          Retry
        </button>
      )}
    </M3Div>
  )
}

export function MobileEmptyBlock({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <M3Div className="m3-empty">
      <strong>{title}</strong>
      {body && <p style={{ marginTop: 8 }}>{body}</p>}
      {action}
    </M3Div>
  )
}

type BootProps = {
  state?: BackendConnectionState
  title?: string
  sub?: string
  onRetry?: () => void
  compact?: boolean
}

/** Attivro-branded connection / wake-up experience (not a blank skeleton). */
export function MobileBootBlock({
  state = 'connecting',
  title,
  sub,
  onRetry,
  compact = false,
}: BootProps) {
  const copy = connectionStatusCopy(state)
  const heading = title ?? copy.title
  const detail = sub ?? copy.sub
  const fail = state === 'offline' || state === 'timeout' || state === 'error'
  const pulse = !fail && state !== 'ready'

  return (
    <div
      className="m3-boot"
      style={compact ? { minHeight: 180, padding: '24px 12px' } : undefined}
      data-testid="mobile-boot"
      data-state={state}
      aria-busy={!fail}
      role="status"
    >
      <div className={`m3-boot__logo${pulse ? ' is-pulse' : ''}`} aria-hidden>
        <CalendarCheck size={26} />
      </div>
      <p className="m3-boot__title">{heading}</p>
      <p className="m3-boot__sub">{detail}</p>
      {fail && onRetry && (
        <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 8, width: 'auto', minWidth: 140 }} onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  )
}
