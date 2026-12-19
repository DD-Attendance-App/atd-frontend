import {
  ArrowDownToLine, Building2, Calendar, CalendarCheck, ChevronLeft, ChevronRight, ClipboardList,
  Download, FileSpreadsheet, IndianRupee, Info, Palette, Pencil, Search, Settings2, Share2, Shield,
  Smartphone, User, Wallet,
} from 'lucide-react'
import { MobileShell } from '../../../components/MobileShell'
import {
  ATTENDANCE_TYPES, DASHBOARD_META, EMPLOYEES_ACTIVE, EMPLOYEES_ATT, PAYROLL, SALARY_ROWS,
  attendanceSummary,
} from '../../../fixtures/admin-fixtures'
import {
  M3Big, M3Block, M3Caption, M3Card, M3Div, M3List, M3Money, M3Muted, M3Row, M3Small, M3Span, ProgressRing,
  SettingRow, fmtInr,
} from '../../../components/ui-helpers'
import { V3_PROTO_LABEL } from './auth-screens'

const PROTOTYPE_VERSION = `1.0.7 (${V3_PROTO_LABEL})`
const ATT_SUM = attendanceSummary(EMPLOYEES_ATT)

export function V3AdminDashboard() {
  const m = DASHBOARD_META
  return (
    <MobileShell activeNav="home" warehouse={m.warehouse} avatarLabel="GS">
      <M3Muted>{m.dateLabel}</M3Muted>
      <h2 className="m3-screen-h1" style={{ marginBottom: 4 }}>{m.greeting}, {m.name}</h2>
      <M3Muted style={{ marginBottom: 14 }}>Track attendance and payroll for {m.warehouse}</M3Muted>

      <M3Div className="m3-surface-card" style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
        <ProgressRing
          pct={ATT_SUM.pct}
          center={(
            <>
              <M3Div style={{ fontSize: '1.2rem', fontWeight: 900 }}>{ATT_SUM.marked}/{ATT_SUM.total}</M3Div>
              <M3Muted style={{ fontSize: '0.6875rem' }}>marked</M3Muted>
            </>
          )}
        />
        <M3Block style={{ flex: 1, minWidth: 0 }}>
          <M3Small style={{ marginBottom: 6 }}>Today&apos;s attendance</M3Small>
          <M3Row gap={6} wrap style={{ marginBottom: 10 }}>
            <span className="m3-chip m3-chip--success">Present {ATT_SUM.present}</span>
            <span className="m3-chip m3-chip--error">Absent {ATT_SUM.absent}</span>
            <span className="m3-chip m3-chip--muted">Not marked {ATT_SUM.notMarked}</span>
          </M3Row>
          <button type="button" className="m3-btn m3-btn--primary">Mark attendance</button>
        </M3Block>
      </M3Div>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Row justify="space-between" style={{ alignItems: 'flex-start' }}>
          <M3Block>
            <M3Caption>Monthly payroll</M3Caption>
            <M3Muted>Outstanding</M3Muted>
            <M3Money>{fmtInr(PAYROLL.outstanding)}</M3Money>
          </M3Block>
          <span className="m3-chip m3-chip--muted">{PAYROLL.paidPct}% paid</span>
        </M3Row>
        <M3Div className="m3-progress" style={{ margin: '10px 0' }}><span style={{ width: `${PAYROLL.paidPct}%` }} /></M3Div>
        <M3Row justify="space-between" style={{ fontSize: 'var(--m3-caption)' }}>
          <span>Payable <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtInr(PAYROLL.payable)}</strong></span>
          <span>Paid <strong style={{ color: 'var(--m3-success)', fontVariantNumeric: 'tabular-nums' }}>{fmtInr(PAYROLL.paid)}</strong></span>
        </M3Row>
      </M3Div>

      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <M3Card flex={1}>
          <M3Caption>Active employees</M3Caption>
          <M3Big>{m.activeEmployees}</M3Big>
        </M3Card>
        <M3Card flex={1}>
          <M3Caption>Pending requests</M3Caption>
          <M3Big>{m.pendingRequests}</M3Big>
        </M3Card>
      </M3Row>

      <M3Small>Quick actions</M3Small>
      <M3Div className="m3-quick-grid" style={{ marginTop: 8 }}>
        <QuickAction icon={CalendarCheck} label="Attendance" />
        <QuickAction icon={IndianRupee} label="Salary" />
        <QuickAction icon={FileSpreadsheet} label="Reports" />
        <QuickAction icon={Settings2} label="Settings" />
      </M3Div>
    </MobileShell>
  )
}

function QuickAction({ icon: Icon, label }: { icon: typeof CalendarCheck; label: string }) {
  return (
    <button type="button" className="m3-quick-btn">
      <span className="m3-quick-btn__icon"><Icon size={20} /></span>
      {label}
    </button>
  )
}

export function V3AdminAttendance({ saveState = 'idle' }: { saveState?: 'idle' | 'saving' | 'success' | 'error' }) {
  const footerLabel =
    saveState === 'saving' ? 'Saving…' :
    saveState === 'success' ? 'Saved' :
    saveState === 'error' ? 'Retry save' :
    `Save changes (${ATT_SUM.dirty})`

  return (
    <MobileShell
      activeNav="attendance"
      subPage={{ title: 'Attendance', subtitle: `${ATT_SUM.marked} of ${ATT_SUM.total} marked · tap status to cycle` }}
      stickyFooter={(
        <button
          type="button"
          className="m3-btn m3-btn--primary"
          disabled={saveState === 'saving' || ATT_SUM.dirty === 0}
        >
          {footerLabel}
        </button>
      )}
    >
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 48, padding: 0 }} aria-label="Previous day"><ChevronLeft size={20} /></button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 48 }}><Calendar size={16} /> 19 Dec 2026</button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 48, padding: 0 }} aria-label="Next day"><ChevronRight size={20} /></button>
      </M3Row>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <span className="m3-chip m3-chip--success">{ATT_SUM.marked}/{ATT_SUM.total} marked</span>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 48 }}>Bulk mark…</button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto', padding: '0 14px', minHeight: 48 }}>Undo</button>
      </M3Row>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12, padding: 12 }}>
        <M3Small style={{ marginBottom: 8 }}>Legend</M3Small>
        <M3Row gap={6} wrap>
          {ATTENDANCE_TYPES.map(t => (
            <span key={t.code} className={`m3-chip m3-chip--${t.semantic === 'muted' ? 'muted' : t.semantic === 'success' ? 'success' : t.semantic === 'error' ? 'error' : t.semantic === 'warn' ? 'warn' : 'info'}`}>
              {t.code} {t.label}
            </span>
          ))}
        </M3Row>
      </M3Div>
      {saveState === 'error' && (
        <p className="m3-field-hint m3-field-hint--error" style={{ marginBottom: 8 }}>Could not save attendance. Check connection and try again.</p>
      )}
      <M3List>
        {EMPLOYEES_ATT.map(e => {
          const type = ATTENDANCE_TYPES.find(t => t.code === e.status)
          return (
            <M3Div key={e.id} className="m3-list-row">
              <M3Div className="m3-avatar" style={{ width: 40, height: 40, fontSize: '0.6875rem' }}>{initials(e.name)}</M3Div>
              <M3Block style={{ flex: 1, minWidth: 0 }}>
                <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</M3Div>
                <M3Muted>{e.code}{e.dirty ? ' · Unsaved' : ''}</M3Muted>
              </M3Block>
              <button
                type="button"
                aria-label={`Status for ${e.name}`}
                style={{
                  minWidth: 48, minHeight: 48, borderRadius: 12, border: 'none',
                  background: type ? type.color : 'var(--m3-surface-2)',
                  color: e.status ? '#fff' : 'var(--m3-text-muted)',
                  fontWeight: 800,
                }}
              >
                {e.status || '—'}
              </button>
            </M3Div>
          )
        })}
      </M3List>
    </MobileShell>
  )
}

export function V3AdminSalary({ detail = false }: { detail?: boolean }) {
  if (detail) {
    return (
      <MobileShell activeNav="salary" subPage={{ title: 'Farhan', subtitle: 'EMP001 · Dec 2026' }}>
        <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
          <M3Caption>Net payable</M3Caption>
          <M3Money>{fmtInr(22576.92)}</M3Money>
          <span className="m3-chip m3-chip--warn" style={{ marginTop: 8 }}>Unpaid</span>
        </M3Div>
        <p className="m3-section-label">Breakdown (prototype)</p>
        <M3List>
          {['Base salary', 'Attendance adjustment', 'Advance deduction'].map(row => (
            <M3Div key={row} className="m3-list-row"><span style={{ flex: 1 }}>{row}</span><strong>—</strong></M3Div>
          ))}
        </M3List>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 12 }}>Open full salary sheet on desktop</button>
      </MobileShell>
    )
  }

  return (
    <MobileShell activeNav="salary" subPage={{ title: 'Salary', subtitle: PAYROLL.monthLabel }}>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Row justify="space-between"><M3Muted>Outstanding</M3Muted><span className="m3-chip m3-chip--muted">{PAYROLL.paidPct}% paid</span></M3Row>
        <M3Money>{fmtInr(PAYROLL.outstanding)}</M3Money>
        <M3Div className="m3-progress" style={{ margin: '10px 0' }}><span style={{ width: `${PAYROLL.paidPct}%` }} /></M3Div>
        <M3Row justify="space-between" style={{ fontSize: 'var(--m3-caption)' }}>
          <span>Payable <strong>{fmtInr(PAYROLL.payable)}</strong></span>
          <span>Paid <strong style={{ color: 'var(--m3-success)' }}>{fmtInr(PAYROLL.paid)}</strong></span>
        </M3Row>
        <M3Muted style={{ marginTop: 10, lineHeight: 1.45 }}>{PAYROLL.overpaymentNote}</M3Muted>
      </M3Div>
      <M3List>
        {SALARY_ROWS.map(r => (
          <button key={r.code} type="button" className="m3-list-row m3-list-row--tap" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <M3Row justify="space-between" gap={8}>
              <M3Block style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</M3Div>
                <M3Muted>{r.code}</M3Muted>
              </M3Block>
              <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtInr(r.amt)}</strong>
            </M3Row>
            <M3Row justify="space-between" style={{ marginTop: 8 }}>
              <SalaryChip label={r.chip} kind={r.kind} />
              <M3Div className="m3-progress" style={{ flex: 1, maxWidth: 120, marginLeft: 12 }}><span style={{ width: `${r.pct}%` }} /></M3Div>
            </M3Row>
          </button>
        ))}
      </M3List>
    </MobileShell>
  )
}

function SalaryChip({ label, kind }: { label: string; kind: 'success' | 'warn' | 'error' }) {
  const extra = label === 'Overpaid' ? ' m3-chip--info' : ''
  const base = kind === 'success' ? 'm3-chip--success' : kind === 'error' ? 'm3-chip--error' : 'm3-chip--warn'
  return <span className={`m3-chip ${base}${extra}`}>{label}</span>
}

const REPORTS = [
  { icon: Wallet, label: 'Salary sheet', sub: 'Excel · payable & bank', c: '#0d9488' },
  { icon: Calendar, label: 'Attendance report', sub: 'Excel · day grid', c: '#3b82f6' },
  { icon: IndianRupee, label: 'Day amounts', sub: 'Excel · per-day values', c: '#0891b2' },
  { icon: FileSpreadsheet, label: 'Advances register', sub: 'Excel · advances', c: '#8b5cf6' },
  { icon: ClipboardList, label: 'Attendance types', sub: 'Excel · type rules', c: '#d97706' },
  { icon: Download, label: 'Full pack', sub: 'Excel · combined export', c: '#64748b' },
]

export function V3AdminReports({ rowState = 'idle' }: { rowState?: 'idle' | 'loading' | 'success' | 'error' | 'disabled' }) {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'Reports', subtitle: 'Export spreadsheets' }}>
      <div className="m3-field">
        <label>Workspace</label>
        <select className="m3-select" defaultValue="hq">
          <option value="hq">Head Office (HQ) — MAIN</option>
          <option>Warehouse North Extension Facility (Long Name Test)</option>
        </select>
      </div>
      <div className="m3-field">
        <label>Period</label>
        <select className="m3-select"><option>Dec 2026</option></select>
      </div>
      <p className="m3-section-label">Available reports</p>
      <M3List>
        {REPORTS.map((r, i) => {
          const state = i === 0 ? rowState : 'idle'
          return (
            <M3Div key={r.label} className="m3-doc-row">
              <M3Span className="m3-doc-icon" style={{ background: `${r.c}22`, color: r.c }}><r.icon size={20} /></M3Span>
              <M3Block style={{ flex: 1, minWidth: 0 }}>
                <M3Div style={{ fontWeight: 700 }}>{r.label}</M3Div>
                <M3Muted>
                  {state === 'loading' ? 'Generating…' : state === 'success' ? 'Download ready' : state === 'error' ? 'Export failed' : r.sub}
                </M3Muted>
              </M3Block>
              <button
                type="button"
                className="m3-icon-btn m3-icon-btn--primary"
                aria-label={`Download ${r.label}`}
                disabled={state === 'loading' || state === 'disabled'}
              >
                <ArrowDownToLine size={22} />
              </button>
              <button type="button" className="m3-icon-btn" aria-label={`Share ${r.label}`} disabled={state === 'disabled'}>
                <Share2 size={22} />
              </button>
            </M3Div>
          )
        })}
      </M3List>
    </MobileShell>
  )
}

export function V3AdminEmployees({ mode = 'list' }: { mode?: 'list' | 'detail' | 'edit' | 'past' }) {
  if (mode === 'detail') {
    return (
      <MobileShell activeNav="employees" subPage={{ title: 'Farhan', subtitle: 'EMP001 · Active' }}>
        <M3Row gap={12} style={{ marginBottom: 16 }}>
          <M3Div className="m3-avatar" style={{ width: 56, height: 56 }}>FA</M3Div>
          <M3Block style={{ flex: 1 }}>
            <M3Div style={{ fontWeight: 800 }}>Farhan</M3Div>
            <M3Muted>PIN set · ₹25,000 / month</M3Muted>
          </M3Block>
          <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto', minHeight: 44 }}><Pencil size={16} /> Edit</button>
        </M3Row>
        <M3List>
          <SettingRow icon={<Calendar size={18} />} title="Attendance history" sub="View monthly grid" />
          <SettingRow icon={<IndianRupee size={18} />} title="Salary" sub="Open employee salary detail" />
        </M3List>
      </MobileShell>
    )
  }
  if (mode === 'edit') {
    return (
      <MobileShell activeNav="employees" subPage={{ title: 'Edit employee', subtitle: 'EMP001' }} stickyFooter={<button type="button" className="m3-btn m3-btn--primary">Save employee</button>}>
        {['Full name', 'Employee code', 'Monthly salary'].map(label => (
          <div key={label} className="m3-field">
            <label>{label}</label>
            <div className="m3-input-row"><input defaultValue={label === 'Full name' ? 'Farhan' : label === 'Employee code' ? 'EMP001' : '25000'} /></div>
          </div>
        ))}
      </MobileShell>
    )
  }
  if (mode === 'past') {
    return (
      <MobileShell activeNav="employees" subPage={{ title: 'Past / leave', subtitle: 'Inactive employees' }}>
        <M3Div className="m3-empty">No past employees in this workspace (fixture).</M3Div>
      </MobileShell>
    )
  }

  return (
    <MobileShell activeNav="employees" subPage={{ title: 'Employees', subtitle: `${EMPLOYEES_ACTIVE.length} active · Head Office (HQ)` }}>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 48 }}>Past / leave</button>
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1, minHeight: 48 }}>+ Add</button>
      </M3Row>
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input type="search" placeholder="Search name or code" aria-label="Search employees" />
      </div>
      <M3List>
        {EMPLOYEES_ACTIVE.map(e => (
          <button key={e.code} type="button" className="m3-list-row m3-list-row--tap">
            <M3Div className="m3-avatar" style={{ width: 40, height: 40 }}>{initials(e.name)}</M3Div>
            <M3Block style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</M3Div>
              <M3Muted>{e.code}{e.pin ? ' · PIN set' : ''}</M3Muted>
            </M3Block>
            <M3Span style={{ fontWeight: 700, fontSize: 'var(--m3-caption)', fontVariantNumeric: 'tabular-nums' }}>{e.sal}</M3Span>
            <M3Span className="m3-chevron" aria-hidden>›</M3Span>
          </button>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V3AdminMore() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'More', subtitle: 'Modules & preferences' }}>
      <M3List>
        {[
          { icon: Wallet, label: 'Expenses', sub: 'Claims and reimbursements' },
          { icon: ClipboardList, label: 'Requests', sub: 'Pending approvals' },
          { icon: FileSpreadsheet, label: 'Reports', sub: 'Exports' },
          { icon: Building2, label: 'Organization', sub: 'Sites and structure' },
        ].map(item => (
          <SettingRow key={item.label} icon={<item.icon size={18} />} title={item.label} sub={item.sub} />
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V3AdminSettings({ nativeInstalled = true }: { nativeInstalled?: boolean }) {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'Settings', subtitle: 'Account, workspace & app' }}>
      <p className="m3-section-label">Account</p>
      <M3List style={{ marginBottom: 12 }}><SettingRow icon={<User size={18} />} title="My profile" sub="Name, email, security" /></M3List>
      <p className="m3-section-label">Workspace</p>
      <M3List style={{ marginBottom: 12 }}>
        <SettingRow icon={<Building2 size={18} />} title="Company & sites" sub="Sites, members, structure" />
        <SettingRow icon={<ClipboardList size={18} />} title="Attendance types" sub="Codes, colors, salary rules" />
        <SettingRow icon={<Shield size={18} />} title="Leave bonus rules" sub="Thresholds and compute" />
      </M3List>
      <p className="m3-section-label">Preferences</p>
      <M3List style={{ marginBottom: 12 }}>
        <SettingRow icon={<Palette size={18} />} title="Appearance" sub="Theme, density, text size" />
        <SettingRow icon={<Smartphone size={18} />} title="App updates" sub={`Version ${PROTOTYPE_VERSION}`} />
        <SettingRow icon={<Info size={18} />} title="About Attivro" sub="Version and legal" />
      </M3List>
      <p className="m3-section-label">Support</p>
      <M3List>
        {!nativeInstalled && <SettingRow icon={<Download size={18} />} title="Get the Android app" sub="Install latest build" />}
        <SettingRow icon={<Info size={18} />} title="Help" sub="Contact your administrator" />
      </M3List>
    </MobileShell>
  )
}

export function V3AdminAppearance() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'Appearance', subtitle: 'Saved on this device' }}>
      <p className="m3-section-label">Theme</p>
      <M3Div className="m3-list m3-radio-list" style={{ marginBottom: 12 }}>
        {['Light', 'Dark', 'System'].map((t, i) => (
          <button key={t} type="button" className={i === 1 ? 'is-active' : ''}>
            <span className="m3-radio-dot" aria-hidden />
            <span>{t}</span>
          </button>
        ))}
      </M3Div>
      <p className="m3-section-label">Density</p>
      <M3Div className="m3-segment" style={{ marginBottom: 12 }}>
        <button type="button">Compact</button>
        <button type="button" className="is-active">Comfortable</button>
        <button type="button">Spacious</button>
      </M3Div>
      <p className="m3-section-label">Text size</p>
      <M3Div className="m3-segment" style={{ marginBottom: 12 }}>
        <button type="button">Small</button>
        <button type="button" className="is-active">Medium</button>
        <button type="button">Large</button>
      </M3Div>
      <M3Div className="m3-preview-mini" aria-label="Live preview">
        <strong>Preview</strong>
        <M3Div className="m3-surface-card" style={{ marginTop: 8, padding: 10 }}>
          <M3Div style={{ fontWeight: 700 }}>Sample list row</M3Div>
          <M3Muted>Comfortable density · dark theme</M3Muted>
        </M3Div>
      </M3Div>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 12 }}>Reset viewing defaults</button>
    </MobileShell>
  )
}

export function V3AdminProfile() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'My profile', subtitle: 'Account & security' }}>
      <M3Row gap={12} style={{ marginBottom: 16, alignItems: 'flex-start' }}>
        <M3Div className="m3-avatar" style={{ width: 56, height: 56, fontSize: '1rem' }}>GS</M3Div>
        <M3Block style={{ flex: 1, minWidth: 0 }}>
          <M3Div style={{ fontWeight: 800, fontSize: 'var(--m3-section)' }}>Gurjant Sran</M3Div>
          <M3Muted style={{ wordBreak: 'break-all' }}>admin@example.com</M3Muted>
          <M3Row gap={8} style={{ marginTop: 6, flexWrap: 'wrap' }}>
            <span className="m3-chip m3-chip--muted">Owner</span>
            <span className="m3-chip m3-chip--muted">Head Office (HQ)</span>
          </M3Row>
        </M3Block>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto', minHeight: 44, padding: '0 12px' }}>
          <Pencil size={16} /> Edit
        </button>
      </M3Row>
      <p className="m3-section-label">Account security</p>
      <M3List style={{ marginBottom: 16 }}>
        <M3Div className="m3-list-row">
          <M3Block style={{ flex: 1 }}>
            <M3Div style={{ fontWeight: 600 }}>Password</M3Div>
            <M3Muted>Email reset link (password provider)</M3Muted>
          </M3Block>
          <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto' }}>Reset</button>
        </M3Div>
      </M3List>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ color: 'var(--m3-error)' }}>Sign out</button>
    </MobileShell>
  )
}

export function V3AdminAttendanceTypes() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'Attendance types', subtitle: 'Workspace rules' }}>
      <M3List>
        {ATTENDANCE_TYPES.map(t => (
          <M3Div key={t.code} className="m3-list-row">
            <M3Span style={{ width: 40, height: 40, borderRadius: 10, background: t.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{t.code}</M3Span>
            <M3Block style={{ flex: 1 }}>
              <M3Div style={{ fontWeight: 700 }}>{t.label}</M3Div>
              <M3Muted>Existing salary & reporting rules apply</M3Muted>
            </M3Block>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()
}