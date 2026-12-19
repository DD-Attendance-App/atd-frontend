import { Building2, FileKey2, ScrollText, Search, Shield, Users } from 'lucide-react'
import { MobileShell } from '../../../components/MobileShell'
import { AUDIT_EVENTS, PLATFORM_COMPANIES, PLATFORM_KPIS, PLATFORM_USERS } from '../../../fixtures/platform-fixtures'
import { M3Big, M3Block, M3Caption, M3Card, M3Div, M3List, M3Muted, M3Row, M3Small, SettingRow } from '../../../components/ui-helpers'

export function V3PlatformDashboard() {
  const k = PLATFORM_KPIS
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="overview" avatarLabel="PA">
      <M3Muted style={{ marginBottom: 4 }}>Platform overview</M3Muted>
      <h2 className="m3-screen-h1" style={{ marginBottom: 14 }}>Good morning</h2>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <M3Card flex={1}><M3Caption>Companies</M3Caption><M3Big>{k.companies}</M3Big></M3Card>
        <M3Card flex={1}><M3Caption>Users</M3Caption><M3Big>{k.users}</M3Big></M3Card>
      </M3Row>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Row justify="space-between">
          <span className="m3-chip m3-chip--success">Active {k.active}</span>
          <span className="m3-chip m3-chip--error">Suspended {k.suspended}</span>
        </M3Row>
      </M3Div>
      <M3Small>Recent activity</M3Small>
      <M3List style={{ marginTop: 8 }}>
        {AUDIT_EVENTS.map(ev => (
          <M3Div key={ev.at + ev.action} className="m3-list-row">
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <M3Div style={{ fontWeight: 700 }}>{ev.action}</M3Div>
              <M3Muted>{ev.actor}</M3Muted>
            </M3Block>
            <M3Muted>{ev.at}</M3Muted>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V3PlatformCompanies({ detail = false }: { detail?: boolean }) {
  if (detail) {
    const c = PLATFORM_COMPANIES[0]
    return (
      <MobileShell navPreset="platform" headerVariant="platform" activeNav="companies" subPage={{ title: c.name, subtitle: `${c.plan} plan` }}>
        <M3Row gap={8} style={{ marginBottom: 12 }}>
          <span className="m3-chip m3-chip--success">Active</span>
          <span className="m3-chip m3-chip--muted">{c.users} users</span>
        </M3Row>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ color: 'var(--m3-error)' }}>Suspend company</button>
      </MobileShell>
    )
  }
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="companies" subPage={{ title: 'Companies', subtitle: `${PLATFORM_KPIS.companies} total` }}>
      <SearchBar />
      <M3List style={{ marginTop: 12 }}>
        {PLATFORM_COMPANIES.map(c => (
          <button key={c.name} type="button" className="m3-list-row m3-list-row--tap">
            <M3Div className="m3-avatar" style={{ width: 40, height: 40 }}><Building2 size={18} /></M3Div>
            <M3Block style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</M3Div>
              <M3Muted>{c.plan} · {c.users} users</M3Muted>
            </M3Block>
            <span className={`m3-chip ${c.status === 'active' ? 'm3-chip--success' : 'm3-chip--error'}`}>{c.status}</span>
          </button>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V3PlatformUsers() {
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="users" subPage={{ title: 'Users', subtitle: 'Search platform & tenant users' }}>
      <SearchBar />
      <M3List style={{ marginTop: 12 }}>
        {PLATFORM_USERS.map(u => (
          <M3Div key={u.email} className="m3-list-row">
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</M3Div>
              <M3Muted>{u.role}</M3Muted>
            </M3Block>
            <span className={`m3-chip ${u.enabled ? 'm3-chip--success' : 'm3-chip--muted'}`}>{u.enabled ? 'Enabled' : 'Disabled'}</span>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V3PlatformMore() {
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="more" subPage={{ title: 'More', subtitle: 'Plans, audit & settings' }}>
      <M3List>
        <SettingRow icon={<FileKey2 size={18} />} title="Plans" sub="Subscription tiers" />
        <SettingRow icon={<Shield size={18} />} title="Permissions" sub="Feature flags & roles" />
        <SettingRow icon={<ScrollText size={18} />} title="Audit logs" sub="Read-only activity" />
        <SettingRow icon={<Users size={18} />} title="Platform settings" sub="Super admin preferences" />
      </M3List>
    </MobileShell>
  )
}

export function V3PlatformPlans() {
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="more" subPage={{ title: 'Plans', subtitle: 'Existing plan management' }}>
      <M3List>
        {['Trial', 'Starter', 'Business', 'Enterprise'].map(p => (
          <M3Div key={p} className="m3-list-row"><span style={{ flex: 1, fontWeight: 700 }}>{p}</span><span className="m3-chevron">›</span></M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V3PlatformPermissions() {
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="more" subPage={{ title: 'Permissions', subtitle: 'Authorization matrix (read-only preview)' }}>
      <M3Muted style={{ marginBottom: 12 }}>Matches existing platform permission UI — mobile layout groups toggles by module.</M3Muted>
      {['Companies', 'Users', 'Billing'].map(section => (
        <M3Div key={section} className="m3-surface-card" style={{ marginBottom: 8 }}>
          <M3Div style={{ fontWeight: 700 }}>{section}</M3Div>
          <M3Muted>View / edit flags preserved from production rules</M3Muted>
        </M3Div>
      ))}
    </MobileShell>
  )
}

export function V3PlatformAudit() {
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="more" subPage={{ title: 'Audit logs', subtitle: 'Filters: date · action · user' }}>
      <M3List>
        {AUDIT_EVENTS.map(ev => (
          <button key={ev.at} type="button" className="m3-list-row m3-list-row--tap">
            <M3Block style={{ flex: 1, textAlign: 'left' }}>
              <M3Div style={{ fontWeight: 700 }}>{ev.action}</M3Div>
              <M3Muted>{ev.actor} · {ev.at}</M3Muted>
            </M3Block>
          </button>
        ))}
      </M3List>
    </MobileShell>
  )
}

function SearchBar() {
  return (
    <div className="m3-input-row">
      <Search size={18} color="var(--m3-text-muted)" />
      <input type="search" placeholder="Search" aria-label="Search" />
    </div>
  )
}