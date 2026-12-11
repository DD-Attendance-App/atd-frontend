import { Link } from 'react-router-dom'

export function PlaceholderPage({ title, backTo = '/' }: { title: string; backTo?: string }) {
  return (
    <div className="min-h-dvh p-6" style={{ background: 'var(--surface)', color: 'var(--text)' }}>
      <div
        className="mx-auto max-w-lg rounded-2xl p-6"
        style={{ background: 'var(--panel)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}
      >
        <h1 className="text-xl font-black">{title}</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
          Screen scaffold — full UI in later phases.
        </p>
        <Link
          to={backTo}
          className="mt-4 inline-block text-sm font-bold"
          style={{ color: 'var(--green-primary)' }}
        >
          ← Back
        </Link>
      </div>
    </div>
  )
}
