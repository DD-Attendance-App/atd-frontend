import type { CSSProperties, ReactNode } from 'react'
import {
  ArrowDownToLine, Building2, Calendar, CalendarCheck, ChevronLeft, ChevronRight,
  ClipboardList, Download, Eye, FileSpreadsheet, IndianRupee, Info, Mail, Lock,
  Palette, Pencil, Search, Settings2, Share2, Shield, Smartphone, User, Users, Wallet,
} from 'lucide-react'
import { GoogleSignInMark } from '../../../components/GoogleSignInMark'
import { MobileAuthBrand, MobileAuthShell, MobileShell } from '../../../components/MobileShell'

const PROTOTYPE_VERSION = '1.0.7 (proto V2)'

export function V2Login({ filled = true }: { filled?: boolean }) {
  return (
    <MobileAuthShell>
      <MobileAuthBrand />
      <h1 style={{ fontSize: 'var(--m3-title)', fontWeight: 800, margin: '0 0 4px' }}>Welcome back</h1>
      <p style={{ margin: '0 0 16px', color: 'var(--m3-text-muted)', fontSize: 'var(--m3-caption)' }}>
        Sign in to manage your workspace.
      </p>
      <div className="m3-segment">
        <button type="button" className="is-active">Administrator</button>
        <button type="button">Employee</button>
      </div>
      <div className="m3-field">
        <label htmlFor="v2-email">Email address</label>
        <div className="m3-input-row">
          <Mail size={18} color="var(--m3-text-muted)" aria-hidden />
          <input
            id="v2-email"
            type="email"
            placeholder="you@company.com"
            defaultValue={filled ? 'admin@example.com' : ''}
            autoComplete="email"
          />
        </div>
      </div>
      <div className="m3-field">
        <label htmlFor="v2-pw">Password</label>
        <div className="m3-input-row">
          <Lock size={18} color="var(--m3-text-muted)" aria-hidden />
          <input
            id="v2-pw"
            type="password"
            placeholder="Your password"
            defaultValue={filled ? '••••••••' : ''}
            autoComplete="current-password"
          />
          <button type="button" className="m3-icon-btn" aria-label="Show password"><Eye size={18} /></button>
        </div>
      </div>
      <button type="button" className="m3-btn m3-btn--ghost" style={{ marginBottom: 12 }}>Forgot password?</button>
      <button type="button" className="m3-btn m3-btn--primary">Sign in</button>
      <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--m3-text-muted)', margin: '16px 0' }}>or</p>
      <button type="button" className="m3-btn m3-btn--google"><GoogleSignInMark /> Continue with Google</button>
      <p style={{ textAlign: 'center', marginTop: 'auto', paddingTop: 20, fontSize: 'var(--m3-body)', color: 'var(--m3-text-muted)' }}>
        New here?{' '}
        <span style={{ color: 'var(--m3-primary)', fontWeight: 700 }}>Create an account</span>
      </p>
    </MobileAuthShell>
  )
}

export function V2Register() {
  return (
    <MobileAuthShell>
      <MobileAuthBrand />
      <h1 style={{ fontSize: 'var(--m3-title)', fontWeight: 800, margin: '0 0 4px' }}>Create your account</h1>
      <p style={{ margin: '0 0 16px', color: 'var(--m3-text-muted)', fontSize: 'var(--m3-caption)' }}>
        Start your workspace in minutes.
      </p>
      <div className="m3-segment">
        <button type="button" className="is-active">Administrator</button>
        <button type="button">Employee</button>
      </div>
      {[
        { id: 'name', label: 'Full name', icon: User, ph: 'Your name' },
        { id: 'email', label: 'Email', icon: Mail, ph: 'you@company.com' },
        { id: 'pw', label: 'Password', icon: Lock, ph: 'At least 8 characters', type: 'password' },
        { id: 'confirm', label: 'Confirm password', icon: Lock, ph: 'Repeat password', type: 'password' },
      ].map(f => (
        <div key={f.id} className="m3-field">
          <label htmlFor={f.id}>{f.label}</label>
          <div className="m3-input-row">
            <f.icon size={18} color="var(--m3-text-muted)" aria-hidden />
            <input id={f.id} type={f.type ?? 'text'} placeholder={f.ph} />
            {f.type === 'password' && (
              <button type="button" className="m3-icon-btn" aria-label="Show password"><Eye size={18} /></button>
            )}
          </div>
        </div>
      ))}
      <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 4 }}>Create account</button>
      <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--m3-text-muted)', margin: '16px 0' }}>or</p>
      <button type="button" className="m3-btn m3-btn--google"><GoogleSignInMark /> Continue with Google</button>
      <p style={{ textAlign: 'center', marginTop: 'auto', paddingTop: 16, color: 'var(--m3-text-muted)' }}>
        Already have an account? <span style={{ color: 'var(--m3-primary)', fontWeight: 700 }}>Sign in</span>
      </p>
    </MobileAuthShell>
  )
}

function ProgressRing({ pct, center }: { pct: number; center: ReactNode }) {
  const style = { background: `conic-gradient(var(--m3-primary) ${pct * 3.6}deg, var(--m3-surface-2) 0deg)` } satisfies CSSProperties
  return (
    <div className="m3-ring" style={style}>
      <div className="m3-ring__inner">{center}</div>
    </div>
  )
}

/** Concept A — attendance hero ring + payroll card */
export function V2DashboardA() {
  const marked = 2
  const total = 6
  const pct = Math.round((marked / total) * 100)
  return (
    <MobileShell activeNav="home">
      <p style={{ margin: '0 0 2px', fontSize: 'var(--m3-caption)', color: 'var(--m3-text-muted)' }}>Saturday, 19 December</p>
      <h2 style={{ margin: '0 0 12px', fontSize: 'var(--m3-title)', fontWeight: 800 }}>Good morning, Gurjant</h2>
      <div className="m3-surface-card" style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
        <ProgressRing
          pct={pct}
          center={(
            <>
              <div style={{ fontSize: '1.25rem', fontWeight: 900 }}>{marked}/{total}</div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--m3-text-muted)' }}>marked</div>
            </>
          )}
        />
        <M3Block style={{ flex: 1 }}>
          <div className="m3-section-label" style={{ marginBottom: 4 }}>Today&apos;s attendance</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <span className="m3-chip m3-chip--success">Present 2</span>
            <span className="m3-chip m3-chip--muted">Not marked 4</span>
          </div>
          <button type="button" className="m3-btn m3-btn--primary" style={{ minHeight: 44 }}>Mark attendance</button>
        </M3Block>
      </div>
      <div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <M3Muted>Payroll · Dec 2026</M3Muted>
            <M3Muted>Outstanding</M3Muted>
            <M3Money style={{ color: 'var(--m3-error)' }}>₹46,153.85</M3Money>
          </div>
          <span className="m3-chip m3-chip--muted">43% paid</span>
        </div>
        <M3Div className="m3-progress" style={{ margin: '10px 0' }}><span style={{ width: '43%' }} /></M3Div>
        <M3Row justify="space-between" style={{ fontSize: 'var(--m3-caption)' }}>
          <span>Payable <strong style={{ fontVariantNumeric: 'tabular-nums' }}>₹79,269.23</strong></span>
          <span>Paid <strong style={{ color: 'var(--m3-success)', fontVariantNumeric: 'tabular-nums' }}>₹34,115.32</strong></span>
        </M3Row>
      </div>
      <M3Small>Quick actions</M3Small>
      <M3Div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 8 }}>
        <QuickIcon icon={CalendarCheck} label="Mark" />
        <QuickIcon icon={IndianRupee} label="Salary" />
        <QuickIcon icon={Users} label="Staff" />
        <QuickIcon icon={ClipboardList} label="Requests" badge="0" />
      </M3Div>
      <button type="button" className="m3-list-row" style={{ width: '100%', border: '1px solid var(--m3-border)', borderRadius: 12, marginTop: 12, background: 'var(--m3-surface)' }}>
        <Settings2 size={18} color="var(--m3-text-muted)" />
        <span style={{ flex: 1, textAlign: 'left', fontWeight: 600 }}>Attendance settings</span>
        <ChevronRight size={18} color="var(--m3-text-muted)" />
      </button>
    </MobileShell>
  )
}

/** Concept B — horizontal progress strip + split metrics */
export function V2DashboardB() {
  return (
    <MobileShell activeNav="home">
      <p style={{ margin: 0, fontSize: 'var(--m3-caption)', color: 'var(--m3-text-muted)' }}>Head Office (HQ)</p>
      <h2 style={{ margin: '2px 0 12px', fontSize: 'var(--m3-title)', fontWeight: 800 }}>Good morning</h2>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Row justify="space-between" style={{ marginBottom: 8 }}>
          <span style={{ fontWeight: 700 }}>Attendance today</span>
          <span style={{ fontWeight: 800, color: 'var(--m3-primary)' }}>2 / 6</span>
        </M3Row>
        <M3Div className="m3-progress"><span style={{ width: '33%' }} /></M3Div>
        <M3Row justify="space-between" style={{ marginTop: 10, fontSize: 'var(--m3-caption)' }}>
          <span><span style={{ color: 'var(--m3-success)' }}>●</span> Present 2</span>
          <span><span style={{ color: 'var(--m3-text-muted)' }}>●</span> Not marked 4</span>
        </M3Row>
        <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 12, minHeight: 44 }}>Mark attendance</button>
      </M3Div>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12, background: 'var(--m3-surface-2)' }}>
        <M3Muted style={{ fontSize: '0.6875rem', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Outstanding payroll</M3Muted>
        <M3Money>₹46,153.85</M3Money>
        <M3Div className="m3-progress" style={{ margin: '8px 0' }}><span style={{ width: '43%' }} /></M3Div>
        <M3Row gap={16} style={{ fontSize: 'var(--m3-caption)' }}>
          <M3Span>Payable ₹79,269</M3Span>
          <M3Span>Paid ₹34,115</M3Span>
        </M3Row>
      </M3Div>
      <M3Row gap={8}>
        <M3Card flex={1}><M3Caption>Requests</M3Caption><M3Big>0</M3Big></M3Card>
        <M3Card flex={1}><M3Caption>Employees</M3Caption><M3Big>6</M3Big></M3Card>
      </M3Row>
      <M3Small style={{ marginTop: 12 }}>Shortcuts</M3Small>
      <M3List style={{ marginTop: 8 }}>
        {['Salary sheet', 'Employees', 'Reports'].map(l => (
          <div key={l} className="m3-list-row">
            <span style={{ flex: 1, fontWeight: 600 }}>{l}</span>
            <ChevronRight size={18} color="var(--m3-text-muted)" />
          </div>
        ))}
      </M3List>
    </MobileShell>
  )
}

function QuickIcon({ icon: Icon, label, badge }: { icon: typeof CalendarCheck; label: string; badge?: string }) {
  return (
    <M3Div style={{ textAlign: 'center' }}>
      <M3Div style={{ position: 'relative', display: 'inline-flex', padding: 10, borderRadius: 12, background: 'var(--m3-surface-2)' }}>
        <Icon size={20} color="var(--m3-text)" />
        {badge != null && (
          <span style={{ position: 'absolute', top: -4, right: -4, fontSize: 9, fontWeight: 800, background: 'var(--m3-warn)', color: '#000', borderRadius: 999, padding: '2px 5px' }}>{badge}</span>
        )}
      </M3Div>
      <M3Div style={{ fontSize: '0.625rem', marginTop: 4, fontWeight: 600 }}>{label}</M3Div>
    </M3Div>
  )
}

const ATT_EMP = [
  { name: 'Farhan', code: 'EMP001', status: 'P', color: 'var(--m3-success)', label: 'Present' },
  { name: 'Santanu Maity', code: 'EMP002', status: 'P', color: 'var(--m3-success)', label: 'Present' },
  { name: 'Nishikant Kumar Rajeshwaran Iyer', code: 'EMP003', status: '', color: 'var(--m3-surface-2)', label: '—' },
  { name: 'Shanku', code: 'EMP004', status: 'A', color: 'var(--m3-error)', label: 'Absent' },
  { name: 'Rai Sahab', code: 'EMP005', status: 'H', color: 'var(--m3-warn)', label: 'Half day' },
  { name: 'Tushar Kanti Panja', code: 'EMP006', status: 'L', color: 'var(--m3-info)', label: 'Leave' },
]

export function V2Attendance() {
  const marked = ATT_EMP.filter(e => e.status).length
  return (
    <MobileShell
      activeNav="attendance"
      subPage={{ title: 'Attendance', subtitle: '2 of 6 marked · tap to cycle' }}
      showNav
      stickyFooter={(
        <button type="button" className="m3-btn m3-btn--primary">Save changes (1)</button>
      )}
    >
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 44, minHeight: 44, padding: 0 }}><ChevronLeft size={20} /></button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 44 }}>
          <Calendar size={16} /> 19 Dec 2026
        </button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 44, minHeight: 44, padding: 0 }}><ChevronRight size={20} /></button>
      </M3Row>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <span className="m3-chip m3-chip--success">{marked} / 6 marked</span>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 44 }}>Bulk mark…</button>
        <button type="button" className="m3-btn m3-btn--tonal m3-btn--disabled" style={{ width: 'auto', padding: '0 14px', minHeight: 44 }}>Undo</button>
      </M3Row>
      <details style={{ fontSize: 'var(--m3-caption)', color: 'var(--m3-primary)', marginBottom: 8 }}>
        <summary>Status legend</summary>
        <M3Row gap={6} style={{ flexWrap: 'wrap', marginTop: 8 }}>
          {['P Present', 'A Absent', 'H Half', 'L Leave', 'OT OT'].map(s => (
            <span key={s} className="m3-chip m3-chip--muted">{s}</span>
          ))}
        </M3Row>
      </details>
      <M3List>
        {ATT_EMP.map(e => (
          <M3Div key={e.code} className="m3-list-row">
            <M3Div className="m3-avatar" style={{ width: 40, height: 40, fontSize: '0.6875rem' }}>{e.name.slice(0, 2).toUpperCase()}</M3Div>
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <M3Div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</M3Div>
              <M3Muted>{e.code}</M3Muted>
            </M3Block>
            <div
              title={e.label}
              style={{
                minWidth: 48, minHeight: 48, borderRadius: 12,
                background: e.color, color: e.status ? '#fff' : 'var(--m3-text-muted)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800,
              }}
            >
              {e.status || '—'}
            </div>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V2Salary() {
  const rows = [
    { name: 'Farhan', code: 'EMP001', amt: '₹22,576.92', chip: 'Unpaid', chipClass: 'm3-chip--warn', pct: 0 },
    { name: 'Santanu Maity', code: 'EMP002', amt: '₹22,576.92', chip: 'Paid', chipClass: 'm3-chip--success', pct: 100 },
    { name: 'Nishikant Kumar Rajeshwaran Iyer', code: 'EMP003', amt: '₹8,461.54', chip: 'Partial', chipClass: 'm3-chip--warn', pct: 55 },
    { name: 'Shanku', code: 'EMP004', amt: '₹25,000.00', chip: 'Overpaid', chipClass: 'm3-chip--success', pct: 100 },
  ]
  return (
    <MobileShell activeNav="salary" subPage={{ title: 'Salary', subtitle: 'Dec 2026' }}>
      <M3Row justify="center" gap={12} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-icon-btn"><ChevronLeft size={22} /></button>
        <span style={{ fontWeight: 800, fontSize: 'var(--m3-section)' }}>December 2026</span>
        <button type="button" className="m3-icon-btn"><ChevronRight size={22} /></button>
      </M3Row>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Row justify="space-between"><M3Muted>Outstanding</M3Muted><span className="m3-chip m3-chip--muted">43% paid</span></M3Row>
        <M3Money style={{ color: 'var(--m3-error)' }}>₹46,153.85</M3Money>
        <M3Div className="m3-progress" style={{ margin: '10px 0' }}><span style={{ width: '43%' }} /></M3Div>
        <M3Row justify="space-between" style={{ fontSize: 'var(--m3-caption)' }}>
          <span>Payable <strong style={{ fontVariantNumeric: 'tabular-nums' }}>₹79,269.23</strong></span>
          <span>Paid <strong style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--m3-success)' }}>₹34,115.32</strong></span>
        </M3Row>
        <p style={{ margin: '10px 0 0', fontSize: '0.75rem', color: 'var(--m3-text-muted)', lineHeight: 1.4 }}>
          ₹999.94 overpayment credit applied on some rows — outstanding reflects what each employee still owes.
        </p>
      </M3Div>
      <M3List>
        {rows.map(r => (
          <M3Div key={r.code} style={{ padding: '12px 16px', borderBottom: '1px solid var(--m3-border)' }}>
            <M3Row justify="space-between" gap={8}>
              <M3Block style={{ minWidth: 0, flex: 1 }}>
                <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</M3Div>
                <M3Muted>{r.code}</M3Muted>
              </M3Block>
              <strong style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--m3-text)' }}>{r.amt}</strong>
            </M3Row>
            <M3Row justify="space-between" style={{ marginTop: 8 }}>
              <span className={`m3-chip ${r.chipClass}`}>{r.chip}</span>
              <M3Div className="m3-progress" style={{ flex: 1, maxWidth: 120, marginLeft: 12 }}><span style={{ width: `${r.pct}%` }} /></M3Div>
            </M3Row>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

const REPORTS = [
  { icon: Wallet, label: 'Salary sheet', sub: 'Excel · payable & bank', c: '#0d9488' },
  { icon: Calendar, label: 'Attendance report', sub: 'Excel · day grid', c: '#3b82f6' },
  { icon: IndianRupee, label: 'Day amounts', sub: 'Excel · per-day values', c: '#0891b2' },
  { icon: FileSpreadsheet, label: 'Advances register', sub: 'Excel · advances', c: '#8b5cf6' },
  { icon: ClipboardList, label: 'Attendance types', sub: 'Excel · type rules', c: '#d97706' },
  { icon: Download, label: 'Full pack', sub: 'Excel · combined export', c: '#64748b' },
]

export function V2Reports() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'Reports', subtitle: 'Export spreadsheets' }}>
      <div className="m3-field">
        <label>Workspace</label>
        <select
          style={{
            width: '100%', minHeight: 48, borderRadius: 12, border: '1px solid var(--m3-border)',
            background: 'var(--m3-surface)', color: 'inherit', padding: '0 14px', fontWeight: 600,
          }}
        >
          <option>Head Office (HQ) — MAIN</option>
          <option>Warehouse North Extension Facility (Long Name Test)</option>
        </select>
      </div>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <M3Field flex={1} label="Period" value="Dec 2026" />
      </M3Row>
      <p className="m3-section-label">Available reports</p>
      <M3List>
        {REPORTS.map(r => (
          <M3Div key={r.label} className="m3-doc-row">
            <M3Span style={{ width: 40, height: 40, borderRadius: 10, background: `${r.c}22`, color: r.c, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <r.icon size={20} />
            </M3Span>
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <M3Div style={{ fontWeight: 700 }}>{r.label}</M3Div>
              <M3Muted>{r.sub}</M3Muted>
            </M3Block>
            <button type="button" className="m3-icon-btn m3-icon-btn--primary" aria-label={`Download ${r.label}`}>
              <ArrowDownToLine size={22} />
            </button>
            <button type="button" className="m3-icon-btn" aria-label={`Share ${r.label}`}>
              <Share2 size={22} />
            </button>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V2Employees() {
  const list = [
    { name: 'Farhan', code: 'EMP001', sal: '₹25,000' },
    { name: 'Santanu Maity', code: 'EMP002', sal: '₹25,000' },
    { name: 'Nishikant Kumar Rajeshwaran Iyer', code: 'EMP003', sal: '₹18,500' },
    { name: 'Rai Sahab', code: 'EMP005', sal: '₹22,000' },
  ]
  return (
    <MobileShell activeNav="employees" subPage={{ title: 'Employees', subtitle: '6 active · Head Office (HQ)' }}>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 44 }}>Past / leave</button>
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1, minHeight: 44 }}>+ Add</button>
      </M3Row>
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input type="search" placeholder="Search name or code" />
      </div>
      <M3List>
        {list.map(e => (
          <M3Div key={e.code} className="m3-list-row">
            <M3Div className="m3-avatar" style={{ width: 40, height: 40 }}>{e.name.slice(0, 2).toUpperCase()}</M3Div>
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</M3Div>
              <M3Muted>{e.code} · PIN set</M3Muted>
            </M3Block>
            <M3Span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', fontSize: 'var(--m3-caption)' }}>{e.sal}</M3Span>
            <button type="button" className="m3-icon-btn" aria-label="More">⋮</button>
          </M3Div>
        ))}
      </M3List>
    </MobileShell>
  )
}

export function V2Settings() {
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
        <SettingRow icon={<Palette size={18} />} title="Appearance" sub="Theme, density, motion" />
        <SettingRow icon={<Smartphone size={18} />} title="App updates" sub={`Version ${PROTOTYPE_VERSION}`} />
        <SettingRow icon={<Info size={18} />} title="About Attivro" sub="Version and download" />
      </M3List>
      <p className="m3-section-label">Support</p>
      <M3List>
        <SettingRow icon={<CalendarCheck size={18} />} title="Get the Android app" sub="Install latest build" />
        <SettingRow icon={<Info size={18} />} title="Help" sub="Contact your admin" />
      </M3List>
    </MobileShell>
  )
}

export function V2Appearance() {
  return (
    <MobileShell
      activeNav="more"
      subPage={{ title: 'Appearance', subtitle: 'Viewing preferences on this device' }}
    >
      <p className="m3-section-label">Theme</p>
      <M3Div className="m3-list m3-radio-list" style={{ marginBottom: 12 }}>
        {['Light', 'Dark', 'System'].map((t, i) => (
          <button key={t} type="button" className={i === 1 ? 'is-active' : ''}>{t}</button>
        ))}
      </M3Div>
      <p className="m3-section-label">Density</p>
      <M3Div className="m3-segment" style={{ marginBottom: 12 }}>
        <button type="button" className="is-active">Compact</button>
        <button type="button">Comfortable</button>
        <button type="button">Spacious</button>
      </M3Div>
      <p className="m3-section-label">Text size</p>
      <M3Div className="m3-segment" style={{ marginBottom: 12 }}>
        <button type="button">Small</button>
        <button type="button" className="is-active">Medium</button>
        <button type="button">Large</button>
      </M3Div>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 8 }}>Reset viewing defaults</button>
    </MobileShell>
  )
}

export function V2Profile() {
  return (
    <MobileShell activeNav="more" subPage={{ title: 'My profile', subtitle: 'Account & security' }}>
      <M3Row gap={12} style={{ marginBottom: 16 }}>
        <M3Div className="m3-avatar" style={{ width: 56, height: 56, fontSize: '1rem' }}>GS</M3Div>
        <M3Block style={{ flex: 1 }}>
          <M3Div style={{ fontWeight: 800, fontSize: 'var(--m3-section)' }}>Gurjant Sran</M3Div>
          <M3Muted style={{ wordBreak: 'break-all' }}>admin@example.com</M3Muted>
          <M3Row gap={8} style={{ marginTop: 6 }}>
            <span className="m3-chip m3-chip--muted">Owner</span>
            <span className="m3-chip m3-chip--muted">Head Office (HQ)</span>
          </M3Row>
        </M3Block>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto', minHeight: 40, padding: '0 12px' }}>
          <Pencil size={16} /> Edit
        </button>
      </M3Row>
      <p className="m3-section-label">Account security</p>
      <M3List style={{ marginBottom: 16 }}>
        <M3Div className="m3-list-row">
          <M3Block style={{ flex: 1 }}>
            <M3Div style={{ fontWeight: 600 }}>Password</M3Div>
            <M3Muted>Send reset link to your email</M3Muted>
          </M3Block>
          <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto' }}>Reset</button>
        </M3Div>
      </M3List>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ color: 'var(--m3-error)', borderColor: 'color-mix(in srgb, var(--m3-error) 40%, var(--m3-border))' }}>
        Sign out
      </button>
    </MobileShell>
  )
}

function SettingRow({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <M3Div className="m3-list-row">
      <M3Span style={{ color: 'var(--m3-primary)' }}>{icon}</M3Span>
      <M3Block style={{ flex: 1 }}>
        <M3Div style={{ fontWeight: 600 }}>{title}</M3Div>
        <M3Muted>{sub}</M3Muted>
      </M3Block>
      <ChevronRight size={18} color="var(--m3-text-muted)" />
    </M3Div>
  )
}

/* minimal layout helpers — avoid polluting global DOM */
function M3Div(props: { children?: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={props.className} style={props.style}>{props.children}</div>
}
function M3Block(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div style={props.style}>{props.children}</div>
}
function M3Span(props: { children?: ReactNode; style?: CSSProperties }) {
  return <span style={props.style}>{props.children}</span>
}
function M3Row(props: { children?: ReactNode; style?: CSSProperties; justify?: string; gap?: number }) {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: props.justify, gap: props.gap, ...props.style }}>{props.children}</div>
}
function M3List(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div className="m3-list" style={props.style}>{props.children}</div>
}
function M3Small(props: { children?: ReactNode; style?: CSSProperties }) {
  return <p className="m3-section-label" style={props.style}>{props.children}</p>
}
function M3Muted(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div style={{ fontSize: 'var(--m3-caption)', color: 'var(--m3-text-muted)', ...props.style }}>{props.children}</div>
}
function M3Money(props: { children?: ReactNode; style?: CSSProperties }) {
  return <div className="m3-money" style={props.style}>{props.children}</div>
}
function M3Card(props: { children?: ReactNode; flex?: number }) {
  return <M3Div className="m3-surface-card" style={{ flex: props.flex }}>{props.children}</M3Div>
}
function M3Caption(props: { children?: ReactNode }) {
  return <M3Muted style={{ fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{props.children}</M3Muted>
}
function M3Big(props: { children?: ReactNode }) {
  return <M3Div style={{ fontSize: '1.5rem', fontWeight: 900 }}>{props.children}</M3Div>
}
function M3Field(props: { label: string; value: string; flex?: number }) {
  return (
    <div className="m3-field" style={{ flex: props.flex, marginBottom: 0 }}>
      <label>{props.label}</label>
      <select style={{ width: '100%', minHeight: 48, borderRadius: 12, border: '1px solid var(--m3-border)', background: 'var(--m3-surface)', color: 'inherit', padding: '0 12px' }}>
        <option>{props.value}</option>
      </select>
    </div>
  )
}