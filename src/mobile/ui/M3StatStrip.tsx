type Stat = { label: string; value: number | string; tone?: 'default' | 'ok' | 'warn' | 'danger' }

export function M3StatStrip({ items }: { items: Stat[] }) {
  return (
    <div className="m3-stat-strip">
      {items.map(item => (
        <div key={item.label} className={`m3-stat m3-stat--${item.tone ?? 'default'}`}>
          <div className="m3-stat__value">{item.value}</div>
          <div className="m3-stat__label">{item.label}</div>
        </div>
      ))}
    </div>
  )
}