import type { CSSProperties, ReactNode } from 'react'

export function fmtInr(n: number) {
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function M3Div(props: { children?: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={props.className} style={props.style}>{props.children}</div>
}
export function M3Block(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div style={props.style}>{props.children}</div>
}
export function M3Span(props: { children?: ReactNode; style?: CSSProperties; className?: string }) {
  return <span className={props.className} style={props.style}>{props.children}</span>
}
export function M3Row(props: { children?: ReactNode; style?: CSSProperties; justify?: string; gap?: number; wrap?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: props.justify,
        gap: props.gap,
        flexWrap: props.wrap ? 'wrap' : undefined,
        ...props.style,
      }}
    >
      {props.children}
    </div>
  )
}
export function M3List(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div className="m3-list" style={props.style}>{props.children}</div>
}
export function M3Small(props: { children?: ReactNode; style?: CSSProperties }) {
  return <p className="m3-section-label" style={props.style}>{props.children}</p>
}
export function M3Muted(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div style={{ fontSize: 'var(--m3-caption)', color: 'var(--m3-text-muted)', ...props.style }}>{props.children}</div>
}
export function M3Money(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div className="m3-money" style={props.style}>{props.children}</div>
}
export function M3Card(props: { children?: ReactNode; flex?: number; style?: CSSProperties }) {
  return <M3Div className="m3-surface-card" style={{ flex: props.flex, ...props.style }}>{props.children}</M3Div>
}
export function M3Caption(props: { children?: ReactNode }) {
  return <M3Muted style={{ fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{props.children}</M3Muted>
}
export function M3Big(props: { children?: ReactNode }) {
  return <M3Div style={{ fontSize: '1.5rem', fontWeight: 900 }}>{props.children}</M3Div>
}

export function ProgressRing({ pct, center }: { pct: number; center: ReactNode }) {
  const style = {
    background: `conic-gradient(var(--m3-primary) ${pct * 3.6}deg, var(--m3-surface-2) 0deg)`,
  } satisfies CSSProperties
  return (
    <div className="m3-ring" style={style}>
      <div className="m3-ring__inner">{center}</div>
    </div>
  )
}

export function SettingRow({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <M3Div className="m3-list-row m3-list-row--tap">
      <M3Span style={{ color: 'var(--m3-primary)' }}>{icon}</M3Span>
      <M3Block style={{ flex: 1, minWidth: 0 }}>
        <M3Div style={{ fontWeight: 600 }}>{title}</M3Div>
        <M3Muted>{sub}</M3Muted>
      </M3Block>
      <M3Span className="m3-chevron" aria-hidden>›</M3Span>
    </M3Div>
  )
}