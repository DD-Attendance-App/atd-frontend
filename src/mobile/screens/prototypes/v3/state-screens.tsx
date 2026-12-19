import { MobileAuthBrand, MobileAuthShell, MobileShell } from '../../../components/MobileShell'
import { V3AdminDashboard } from './admin-screens'
import { M3Div, M3Muted } from '../../../components/ui-helpers'

export function V3StateLoading() {
  return (
    <MobileShell activeNav="home">
      <M3Div className="m3-skeleton" style={{ height: 18, width: '50%', marginBottom: 8 }} />
      <M3Div className="m3-skeleton" style={{ height: 28, width: '70%', marginBottom: 16 }} />
      <M3Div className="m3-skeleton" style={{ height: 140, borderRadius: 12, marginBottom: 12 }} />
      <M3Div className="m3-skeleton" style={{ height: 100, borderRadius: 12 }} />
    </MobileShell>
  )
}

export function V3StateEmpty() {
  return (
    <MobileShell activeNav="employees" subPage={{ title: 'Employees', subtitle: 'Head Office (HQ)' }}>
      <M3Div className="m3-empty">
        <strong>No employees yet</strong>
        <p style={{ marginTop: 8 }}>Add your first team member to start marking attendance.</p>
        <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 16, maxWidth: 240, marginInline: 'auto' }}>Add employee</button>
      </M3Div>
    </MobileShell>
  )
}

export function V3StateError() {
  return (
    <MobileShell activeNav="home">
      <M3Div className="m3-surface-card" style={{ borderColor: 'var(--m3-error)', textAlign: 'center' }}>
        <M3Div style={{ fontWeight: 800, marginBottom: 8 }}>Could not load workspace</M3Div>
        <M3Muted>Check your connection and try again.</M3Muted>
        <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 14 }}>Retry</button>
      </M3Div>
    </MobileShell>
  )
}

export function V3StateOffline() {
  return (
    <>
      <V3AdminDashboard />
      <div className="m3-offline-banner" role="status">You&apos;re offline · showing last saved data</div>
    </>
  )
}

export function V3DialogSignOut() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'Settings' }}>
      <M3Div className="m3-dialog-scrim">
        <div className="m3-dialog" role="dialog" aria-labelledby="signout-title">
          <h2 id="signout-title" style={{ margin: '0 0 8px', fontSize: 'var(--m3-section)' }}>Sign out?</h2>
          <M3Muted>You will need to sign in again to access this workspace.</M3Muted>
          <M3Div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button type="button" className="m3-btn m3-btn--tonal">Cancel</button>
            <button type="button" className="m3-btn m3-btn--primary" style={{ background: 'var(--m3-error)', color: '#fff' }}>Sign out</button>
          </M3Div>
        </div>
      </M3Div>
    </MobileShell>
  )
}

export function V3SheetBulkMark() {
  return (
    <MobileShell activeNav="attendance" subPage={{ title: 'Attendance' }}>
      <M3Div className="m3-sheet-scrim">
        <div className="m3-sheet" role="dialog" aria-label="Bulk mark">
          <M3Div className="m3-sheet__handle" />
          <h2 style={{ margin: '0 0 12px', fontSize: 'var(--m3-section)' }}>Bulk mark</h2>
          <M3Muted style={{ marginBottom: 12 }}>Apply a status to all unmarked employees for this day.</M3Muted>
          {['Present', 'Absent', 'Half day', 'Leave'].map(label => (
            <button key={label} type="button" className="m3-list-row m3-list-row--tap" style={{ borderBottom: '1px solid var(--m3-border)' }}>{label}</button>
          ))}
        </div>
      </M3Div>
    </MobileShell>
  )
}

export function V3DialogAppUpdate() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'App updates' }}>
      <M3Div className="m3-dialog-scrim">
        <M3Div className="m3-dialog">
          <h2 style={{ margin: '0 0 8px' }}>Update available</h2>
          <M3Muted>Version 1.0.7 (build 9) is ready. Install from App updates in Settings.</M3Muted>
          <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 16 }}>Download update</button>
          <button type="button" className="m3-btn m3-btn--ghost" style={{ width: '100%', marginTop: 4 }}>Later</button>
        </M3Div>
      </M3Div>
    </MobileShell>
  )
}

export function V3DialogSuspendCompany() {
  return (
    <MobileShell navPreset="platform" headerVariant="platform" activeNav="companies" subPage={{ title: 'Companies' }}>
      <M3Div className="m3-dialog-scrim">
        <M3Div className="m3-dialog">
          <h2 style={{ margin: '0 0 8px' }}>Suspend company?</h2>
          <M3Muted>Tenant users will lose access until reactivated. This matches existing platform behavior.</M3Muted>
          <M3Div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button type="button" className="m3-btn m3-btn--tonal">Cancel</button>
            <button type="button" className="m3-btn m3-btn--primary" style={{ background: 'var(--m3-error)', color: '#fff' }}>Suspend</button>
          </M3Div>
        </M3Div>
      </M3Div>
    </MobileShell>
  )
}

export function V3AuthKeyboard() {
  return (
    <MobileAuthShell>
      <MobileAuthBrand compact />
      <h1 className="m3-screen-h1">Welcome back</h1>
      <M3Muted>Footer links stay above keyboard (prototype layout).</M3Muted>
      <div className="m3-field"><label>Email</label><div className="m3-input-row"><input /></div></div>
      <div className="m3-keyboard-placeholder" aria-hidden>Keyboard region (mock)</div>
    </MobileAuthShell>
  )
}