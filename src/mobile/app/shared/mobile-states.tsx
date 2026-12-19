import { CalendarCheck } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import {
  connectionStatusCopy,
  type BackendConnectionState,
} from '../../../lib/backend-connection'
import { M3Div, M3Muted } from '../../components/ui-helpers'

function Skel({
  height,
  width = '100%',
  radius = 10,
  style,
}: {
  height: number | string
  width?: number | string
  radius?: number
  style?: CSSProperties
}) {
  return (
    <M3Div
      className="m3-skeleton"
      style={{ height, width, borderRadius: radius, marginBottom: 8, ...style }}
    />
  )
}

/** Generic stacked rows — prefer content-aware skeletons below when possible. */
export function MobileLoadingBlock({ rows = 3 }: { rows?: number }) {
  return (
    <div data-testid="mobile-loading-block" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skel key={i} height={i === 0 ? 20 : 56} width={i === 0 ? '55%' : '100%'} />
      ))}
    </div>
  )
}

/** Dashboard / home KPI layout. */
export function MobileDashboardSkeleton() {
  return (
    <div data-testid="mobile-dashboard-skeleton" aria-busy="true" aria-label="Loading dashboard">
      <Skel height={14} width="42%" radius={8} />
      <Skel height={28} width="72%" radius={8} style={{ marginBottom: 14 }} />
      <M3Div className="m3-surface-card" style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12, padding: 14 }}>
        <Skel height={72} width={72} radius={999} style={{ marginBottom: 0, flexShrink: 0 }} />
        <M3Div style={{ flex: 1 }}>
          <Skel height={14} width="40%" radius={6} />
          <Skel height={28} width="70%" radius={8} />
          <Skel height={36} width="100%" radius={10} style={{ marginBottom: 0 }} />
        </M3Div>
      </M3Div>
      <Skel height={96} radius={16} />
      <M3Div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
        <Skel height={72} radius={12} style={{ marginBottom: 0 }} />
        <Skel height={72} radius={12} style={{ marginBottom: 0 }} />
        <Skel height={72} radius={12} style={{ marginBottom: 0 }} />
      </M3Div>
      <Skel height={14} width="30%" radius={6} />
      <MobileCalendarSkeleton compact />
    </div>
  )
}

/** List screens (employees, expenses, requests, team). */
export function MobileListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div data-testid="mobile-list-skeleton" aria-busy="true" aria-label="Loading list">
      <Skel height={40} radius={12} style={{ marginBottom: 12 }} />
      {Array.from({ length: rows }, (_, i) => (
        <M3Div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
          <Skel height={40} width={40} radius={999} style={{ marginBottom: 0, flexShrink: 0 }} />
          <M3Div style={{ flex: 1 }}>
            <Skel height={14} width="55%" radius={6} style={{ marginBottom: 6 }} />
            <Skel height={12} width="35%" radius={6} style={{ marginBottom: 0 }} />
          </M3Div>
          <Skel height={24} width={48} radius={8} style={{ marginBottom: 0 }} />
        </M3Div>
      ))}
    </div>
  )
}

/** Attendance / month calendar. */
export function MobileCalendarSkeleton({ compact = false }: { compact?: boolean }) {
  const cell = compact ? 28 : 44
  return (
    <div data-testid="mobile-calendar-skeleton" aria-busy="true" aria-label="Loading calendar">
      {!compact && (
        <M3Div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
          <Skel height={36} width={36} radius={10} style={{ marginBottom: 0 }} />
          <Skel height={20} width="40%" radius={8} style={{ marginBottom: 0, alignSelf: 'center' }} />
          <Skel height={36} width={36} radius={10} style={{ marginBottom: 0 }} />
        </M3Div>
      )}
      <M3Div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
        {Array.from({ length: 7 }, (_, i) => (
          <Skel key={`d-${i}`} height={12} radius={4} style={{ marginBottom: 0 }} />
        ))}
        {Array.from({ length: compact ? 28 : 35 }, (_, i) => (
          <Skel key={i} height={cell} radius={compact ? 8 : 10} style={{ marginBottom: 0 }} />
        ))}
      </M3Div>
    </div>
  )
}

/** Detail / profile / salary detail. */
export function MobileDetailSkeleton() {
  return (
    <div data-testid="mobile-detail-skeleton" aria-busy="true" aria-label="Loading details">
      <Skel height={20} width="50%" radius={8} />
      <Skel height={14} width="35%" radius={6} style={{ marginBottom: 14 }} />
      <Skel height={110} radius={16} />
      <Skel height={72} radius={12} />
      <Skel height={72} radius={12} />
      <Skel height={48} radius={12} />
    </div>
  )
}

/** Settings / hub rows. */
export function MobileSettingsSkeleton() {
  return (
    <div data-testid="mobile-settings-skeleton" aria-busy="true" aria-label="Loading settings">
      <Skel height={12} width="28%" radius={4} />
      <Skel height={56} radius={12} />
      <Skel height={56} radius={12} />
      <Skel height={12} width="32%" radius={4} style={{ marginTop: 8 }} />
      <Skel height={56} radius={12} />
      <Skel height={56} radius={12} />
    </div>
  )
}

export function MobileErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <M3Div className="m3-surface-card" style={{ borderColor: 'var(--m3-error)' }} data-testid="mobile-error-block">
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
    <M3Div className="m3-empty" data-testid="mobile-empty-block">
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
