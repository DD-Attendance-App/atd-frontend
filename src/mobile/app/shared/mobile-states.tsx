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

export function MobileEmptyBlock({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <M3Div className="m3-empty">
      <strong>{title}</strong>
      {body && <p style={{ marginTop: 8 }}>{body}</p>}
      {action}
    </M3Div>
  )
}