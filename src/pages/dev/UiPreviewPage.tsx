/**
 * Dev-only static UI fixtures for screenshots (no production credentials).
 */
import { CalendarCheck, IndianRupee, Settings, UserRound, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppUpdateSettingsPanel } from '../../components/updates/AppUpdateSettingsPanel'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { SettingsNavRow } from '../../components/settings/SettingsNavRow'

export function UiPreviewPage() {
  return (
    <PageStack>
      <PageSticky>
        <PageHeader title="UI preview (dev)" subtitle="Mock authenticated screens for visual QA" />
      </PageSticky>

      <p className="text-muted" style={{ fontSize: '0.875rem' }}>
        <Link to="/">← Back to login</Link>
      </p>

      <section className="panel glass-card" aria-label="Dashboard preview">
        <div className="panel__head">Dashboard</div>
        <div className="panel__body dash-hero">
          <div className="dash-kpi-grid">
            {[
              { label: 'Present today', value: '24' },
              { label: 'Not marked', value: '2' },
              { label: 'Pending requests', value: '3' },
              { label: 'Balance due', value: '₹12,400' },
            ].map(k => (
              <div key={k.label} className="dash-kpi">
                <div className="dash-kpi__label">{k.label}</div>
                <div className="dash-kpi__value">{k.value}</div>
              </div>
            ))}
          </div>
          <div className="dash-actions" style={{ marginTop: 14 }}>
            <div className="dash-action">
              <div className="dash-action__icon" style={{ background: 'var(--tint-success)', color: 'var(--tint-success-fg)' }}>
                <CalendarCheck size={20} />
              </div>
              <div className="dash-action__title">Mark attendance</div>
              <div className="dash-action__sub">2 left to mark</div>
            </div>
            <div className="dash-action">
              <div className="dash-action__icon" style={{ background: 'var(--tint-info)', color: 'var(--tint-info-fg)' }}>
                <IndianRupee size={20} />
              </div>
              <div className="dash-action__title">Salary sheet</div>
              <div className="dash-action__sub">December 2026</div>
            </div>
          </div>
        </div>
      </section>

      <section className="panel glass-card" aria-label="Settings hub preview">
        <div className="panel__head">Settings hub</div>
        <div className="panel__body" style={{ padding: 0 }}>
          <SettingsNavRow to="#" icon={<UserRound size={18} />} title="My profile" description="Name, security, sign out" />
          <SettingsNavRow to="#" icon={<Settings size={18} />} title="Attendance rules" description="Types, OT, leave bonus" />
          <SettingsNavRow to="#" icon={<Users size={18} />} title="Organization" description="Team and sites" />
        </div>
      </section>

      <section className="panel glass-card profile-card" aria-label="Profile preview">
        <div className="profile-card__avatar" aria-hidden>GA</div>
        <div className="profile-card__main">
          <p className="profile-card__name">Gurjar Admin</p>
          <p className="text-muted">admin@example.com</p>
          <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Workspace: Acme Logistics</p>
        </div>
      </section>

      <section className="panel glass-card" aria-label="App updates preview">
        <div className="panel__head">App updates</div>
        <div className="panel__body">
          <AppUpdateSettingsPanel />
        </div>
      </section>
    </PageStack>
  )
}