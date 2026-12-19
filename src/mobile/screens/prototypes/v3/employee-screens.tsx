import { Calendar, CalendarCheck, ClipboardList, Palette, Smartphone, User, Wallet } from 'lucide-react'
import { MobileShell } from '../../../components/MobileShell'
import { EMP_ATT_HISTORY, EMP_REQUESTS, EMP_SELF } from '../../../fixtures/employee-fixtures'
import {
  M3Big, M3Block, M3Caption, M3Card, M3Div, M3List, M3Money, M3Muted, M3Row, M3Small, SettingRow, fmtInr, ProgressRing,
} from '../../../components/ui-helpers'

export function V3EmployeeDashboard() {
  const e = EMP_SELF
  const attPct = Math.round((e.monthPresent / e.monthTotal) * 100)
  return (
    <MobileShell
      navPreset="employee"
      headerVariant="employee"
      activeNav="home"
      warehouse={e.warehouse}
      avatarLabel="FA"
    >
      <M3Muted>Saturday, 19 December</M3Muted>
      <h2 className="m3-screen-h1" style={{ marginBottom: 4 }}>Hello, {e.name}</h2>
      <M3Muted style={{ marginBottom: 14 }}>{e.code} · {e.warehouse}</M3Muted>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Small style={{ marginBottom: 6 }}>Today</M3Small>
        <M3Row justify="space-between">
          <span className="m3-chip m3-chip--success">{e.todayStatus}</span>
          <M3Muted>Marked by administrator</M3Muted>
        </M3Row>
      </M3Div>

      <M3Div className="m3-surface-card" style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 12 }}>
        <ProgressRing
          pct={attPct}
          center={<M3Div style={{ fontWeight: 900 }}>{e.monthPresent}/{e.monthTotal}</M3Div>}
        />
        <M3Block>
          <M3Caption>December attendance</M3Caption>
          <M3Muted>Days present vs working days</M3Muted>
        </M3Block>
      </M3Div>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Caption>My salary · Dec 2026</M3Caption>
        <M3Money>{fmtInr(22576.92)}</M3Money>
        <span className="m3-chip m3-chip--success" style={{ marginTop: 8 }}>{e.salaryPaidPct}% paid</span>
      </M3Div>

      {e.pendingRequests > 0 && (
        <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
          <M3Row justify="space-between">
            <M3Div style={{ fontWeight: 700 }}>Pending requests</M3Div>
            <M3Big>{e.pendingRequests}</M3Big>
          </M3Row>
        </M3Div>
      )}

      <M3Small>Quick actions</M3Small>
      <M3Row gap={8} style={{ marginTop: 8 }}>
        <M3Card flex={1}><M3Caption>Attendance</M3Caption><CalendarDaysIcon /></M3Card>
        <M3Card flex={1}><M3Caption>Requests</M3Caption><ClipboardList size={20} /></M3Card>
      </M3Row>
    </MobileShell>
  )
}

function CalendarDaysIcon() {
  return <Calendar size={20} color="var(--m3-primary)" />
}

export function V3EmployeeAttendance() {
  return (
    <MobileShell navPreset="employee" headerVariant="employee" activeNav="attendance" subPage={{ title: 'My attendance', subtitle: 'December 2026' }} warehouse={EMP_SELF.warehouse} avatarLabel="FA">
      <M3List>
        {EMP_ATT_HISTORY.map(row => (
          <M3Div key={row.date} className="m3-list-row">
            <M3Block style={{ flex: 1 }}>
              <M3Div style={{ fontWeight: 700 }}>{row.date}</M3Div>
              <M3Muted>{row.label}</M3Muted>
            </M3Block>
            <M3SpanStatus code={row.status} />
          </M3Div>
        ))}
      </M3List>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 12 }}>Request correction</button>
    </MobileShell>
  )
}

function M3SpanStatus({ code }: { code: string }) {
  return (
    <span style={{
      minWidth: 48, minHeight: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800,
      background: code === 'P' ? 'var(--m3-success)' : code === 'A' ? 'var(--m3-error)' : 'var(--m3-info)', color: '#fff',
    }}
    >
      {code}
    </span>
  )
}

export function V3EmployeeSalary() {
  return (
    <MobileShell navPreset="employee" headerVariant="employee" activeNav="salary" subPage={{ title: 'My salary', subtitle: 'Dec 2026' }} warehouse={EMP_SELF.warehouse} avatarLabel="FA">
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Caption>Net paid</M3Caption>
        <M3Money>{fmtInr(22576.92)}</M3Money>
        <M3Muted style={{ marginTop: 8 }}>Outstanding ₹0.00 — no other employees visible</M3Muted>
      </M3Div>
      <p className="m3-section-label">Payment history</p>
      <M3List>
        <M3Div className="m3-list-row"><span style={{ flex: 1 }}>Dec 2026 payout</span><strong>₹22,576.92</strong></M3Div>
      </M3List>
    </MobileShell>
  )
}

export function V3EmployeeRequests() {
  return (
    <MobileShell navPreset="employee" headerVariant="employee" activeNav="more" subPage={{ title: 'My requests', subtitle: 'Leave & corrections' }} warehouse={EMP_SELF.warehouse} avatarLabel="FA">
      <button type="button" className="m3-btn m3-btn--primary" style={{ marginBottom: 12 }}>New request</button>
      <M3List>
        {EMP_REQUESTS.map(r => (
          <M3Div key={r.range + r.type} className="m3-list-row">
            <M3Block style={{ flex: 1 }}>
              <M3Div style={{ fontWeight: 700 }}>{r.type}</M3Div>
              <M3Muted>{r.range}</M3Muted>
            </M3Block>
            <span className={`m3-chip ${r.status === 'pending' ? 'm3-chip--warn' : r.status === 'approved' ? 'm3-chip--success' : 'm3-chip--error'}`}>{r.status}</span>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V3EmployeeMore() {
  return (
    <MobileShell navPreset="employee" headerVariant="employee" activeNav="more" subPage={{ title: 'More', subtitle: 'Self-service menu' }} warehouse={EMP_SELF.warehouse} avatarLabel="FA">
      <M3List>
        <SettingRow icon={<ClipboardList size={18} />} title="My requests" sub="Leave and corrections" />
        <SettingRow icon={<Wallet size={18} />} title="Expenses" sub="Submit claims" />
        <SettingRow icon={<User size={18} />} title="My profile" sub="Contact details" />
        <SettingRow icon={<Palette size={18} />} title="Appearance" sub="Theme & text size" />
        <SettingRow icon={<Smartphone size={18} />} title="App updates" sub="Installed build" />
        <SettingRow icon={<CalendarCheck size={18} />} title="About Attivro" sub="Help & version" />
      </M3List>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 16, color: 'var(--m3-error)' }}>Sign out</button>
    </MobileShell>
  )
}

export function V3EmployeeSettings() {
  return V3EmployeeMore()
}