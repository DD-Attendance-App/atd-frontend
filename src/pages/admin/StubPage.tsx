export function StubPage({ title, note }: { title: string; note?: string }) {
  return (
    <div
      className="rounded-2xl p-5"
      style={{ background: 'var(--panel)', border: '1px solid var(--border)' }}
    >
      <h1 className="text-xl font-black">{title}</h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
        {note ?? 'Full screen ships in Phase 3.'}
      </p>
    </div>
  )
}
