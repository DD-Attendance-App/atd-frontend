import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { M3List, M3Muted, M3Span } from '../../components/ui-helpers'

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <p className="m3-section-label">{title}</p>
      <M3List style={{ marginBottom: 14 }}>{children}</M3List>
    </>
  )
}

export function SettingsNavMobile({
  to, icon, title, description,
}: {
  to: string
  icon: ReactNode
  title: string
  description?: string
}) {
  return (
    <Link to={to} className="m3-list-row m3-list-row--tap" style={{ textDecoration: 'none', color: 'inherit' }}>
      <M3Span style={{ color: 'var(--m3-primary)' }}>{icon}</M3Span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>{title}</div>
        {description && <M3Muted>{description}</M3Muted>}
      </span>
      <M3Span className="m3-chevron" aria-hidden>›</M3Span>
    </Link>
  )
}
