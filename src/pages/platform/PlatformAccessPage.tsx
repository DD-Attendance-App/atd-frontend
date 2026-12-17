import { Link } from 'react-router-dom'
import { Shield } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'

export function PlatformAccessPage() {
  const { admin } = useAuth()

  return (
    <div className="platform-access">
      <div className="platform-access__card glass-card">
        <div className="platform-mark platform-mark--lg" style={{ marginBottom: 16 }}>
          <Shield size={22} />
        </div>
        <h1>Platform console — access required</h1>
        <p className="text-muted">
          Signed in as <strong>{admin?.email ?? 'unknown'}</strong>. This area is for Attivro platform
          super administrators only.
        </p>

        <section className="platform-access__section">
          <h2>URL</h2>
          <p>
            After you have super-admin privileges, open{' '}
            <Link to="/platform">/platform</Link> (overview, companies, users, plans, audit).
          </p>
        </section>

        <section className="platform-access__section">
          <h2>Grant super admin (test database only)</h2>
          <p>
            Never auto-promote users. On your <strong>approved test</strong> Supabase project, run SQL
            once for your verified account:
          </p>
          <pre className="platform-access__code">{`UPDATE user_profiles
SET is_super_admin = true
WHERE email = 'your-verified-email@example.com';`}</pre>
          <p className="text-muted" style={{ fontSize: 13 }}>
            Sign out and sign in again so <code>/api/auth/me</code> returns <code>is_super_admin: true</code>.
            Requires <code>user_profiles</code> column from tenant migrations (v7).
          </p>
        </section>

        <section className="platform-access__section">
          <h2>Blocked by migrations?</h2>
          <ul className="platform-access__list">
            <li><code>companies</code>, <code>plans</code> — apply <code>v7-companies-tenant-foundation.sql</code> on test project</li>
            <li><code>audit_logs</code> — platform mutations fail closed until <code>v7b-tenant-hardening.sql</code> is applied</li>
          </ul>
        </section>

        <div className="platform-access__actions">
          <Link to="/admin" className="btn">Back to admin app</Link>
          <span className="text-muted" style={{ fontSize: 13 }}>
            Provider setup: see <code>atd-backend/docs/AUTH.md</code> in the repo.
          </span>
        </div>
      </div>
    </div>
  )
}