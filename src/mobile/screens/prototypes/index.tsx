import type { ReactNode } from 'react'
import {
  Building2, Calendar, ChevronLeft, ChevronRight, ChevronRight as Chevron,
  ClipboardList, Download, Eye, FileSpreadsheet, IndianRupee, Mail, Lock,
  Palette, Share2, Smartphone, User, Wallet,
} from 'lucide-react'
import { MobileLoginShell, MobilePrototypeShell } from '../../components/MobilePrototypeShell'

export function PrototypeLogin() {
  return (
    <MobileLoginShell>
      <h1 className="m3-screen-title" style={{ marginBottom: 4 }}>Welcome back</h1>
      <p className="m3-screen-sub">Sign in to manage your workspace.</p>
      <div className="m3-segment">
        <button type="button" className="is-active">Administrator</button>
        <button type="button">Employee</button>
      </div>
      <div className="m3-field">
        <label htmlFor="proto-email">Email address</label>
        <div className="m3-input-wrap">
          <Mail size={18} color="var(--m3-on-surface-variant)" aria-hidden />
          <input id="proto-email" type="email" defaultValue="rai.ss987799@gmail.com" autoComplete="email" />
        </div>
      </div>
      <div className="m3-field">
        <label htmlFor="proto-pw">Password</label>
        <div className="m3-input-wrap">
          <Lock size={18} color="var(--m3-on-surface-variant)" aria-hidden />
          <input id="proto-pw" type="password" defaultValue="password" autoComplete="current-password" />
          <button type="button" className="m3-btn--text" style={{ minHeight: 36, padding: 0 }} aria-label="Show password">
            <Eye size={18} />
          </button>
        </div>
      </div>
      <button type="button" className="m3-btn--text" style={{ marginBottom: 16 }}>Forgot password?</button>
      <button type="button" className="m3-btn m3-btn--primary">Sign in</button>
      <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--m3-on-surface-variant)', margin: '20px 0' }}>or</p>
      <button type="button" className="m3-btn m3-btn--tonal">Continue with Google</button>
      <p style={{ textAlign: 'center', marginTop: 'auto', paddingTop: 24, fontSize: '0.875rem', color: 'var(--m3-on-surface-variant)' }}>
        New here? <span style={{ color: 'var(--m3-teal)', fontWeight: 700 }}>Create an account</span>
      </p>
    </MobileLoginShell>
  )
}

export function PrototypeDashboard() {
  return (
    <MobilePrototypeShell activeNav="home" title="Good morning" subtitle="Saturday, 19 Dec · Head Office (HQ)">
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Attendance today</span>
          <span style={{ fontSize: '0.8125rem', color: 'var(--m3-teal)', fontWeight: 800 }}>0 of 6 marked</span>
        </div>
        <div className="m3-progress"><span style={{ width: '0%' }} /></div>
      </div>
      <div className="m3-kpi-row">
        <div className="m3-kpi">
          <div className="m3-kpi__label">Present</div>
          <div className="m3-kpi__value" style={{ color: 'var(--m3-teal)' }}>0</div>
        </div>
        <div className="m3-kpi">
          <div className="m3-kpi__label">Not marked</div>
          <div className="m3-kpi__value" style={{ color: 'var(--m3-error)' }}>6</div>
        </div>
        <div className="m3-kpi">
          <div className="m3-kpi__label">Requests</div>
          <div className="m3-kpi__value">0</div>
        </div>
        <div className="m3-kpi">
          <div className="m3-kpi__label">Outstanding</div>
          <div className="m3-kpi__value" style={{ fontSize: '1rem', color: 'var(--m3-error)' }}>₹46,153</div>
        </div>
      </div>
      <p className="m3-section-label">Quick actions</p>
      <div className="m3-kpi-row">
        {[
          { icon: Calendar, label: 'Mark attendance', sub: '6 left' },
          { icon: IndianRupee, label: 'Salary', sub: 'Dec 2026' },
          { icon: User, label: 'Employees', sub: '6 active' },
          { icon: ClipboardList, label: 'Requests', sub: '0 pending' },
        ].map(a => (
          <div key={a.label} className="m3-kpi" style={{ minHeight: 72 }}>
            <a.icon size={18} color="var(--m3-teal)" />
            <div style={{ fontWeight: 800, fontSize: '0.8125rem', marginTop: 6 }}>{a.label}</div>
            <div style={{ fontSize: '0.6875rem', color: 'var(--m3-on-surface-variant)' }}>{a.sub}</div>
          </div>
        ))}
      </div>
    </MobilePrototypeShell>
  )
}

export function PrototypeAttendance() {
  const emps = ['Farhan', 'Santanu Maity', 'Nishikant', 'Shanku', 'Rai Sahab', 'Tushar Kanti Panja']
  return (
    <MobilePrototypeShell activeNav="attendance" title="Attendance" subtitle="Head Office (HQ) · Tap row to cycle status">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 44, minHeight: 44, padding: 0 }}>
          <ChevronLeft size={20} />
        </button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 44 }}>
          19 Dec 2026
        </button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 44, minHeight: 44, padding: 0 }}>
          <ChevronRight size={20} />
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: 'var(--m3-teal)' }}>0 / 6 marked</span>
        <select style={{ flex: 1, minHeight: 40, borderRadius: 8, border: '1px solid var(--m3-outline)', background: 'var(--m3-surface-container)', color: 'inherit', padding: '0 10px' }}>
          <option>Bulk mark…</option>
        </select>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto', minHeight: 40, padding: '0 12px' }}>Undo</button>
      </div>
      <details style={{ fontSize: '0.8125rem', color: 'var(--m3-teal)', marginBottom: 8 }}>
        <summary style={{ cursor: 'default' }}>Status legend</summary>
      </details>
      <div className="m3-list">
        {emps.map((name, i) => (
          <div key={name} className="m3-list-row">
            <div className="m3-avatar" style={{ width: 40, height: 40, fontSize: '0.6875rem' }}>
              {name.slice(0, 2).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '0.9375rem' }}>{name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--m3-on-surface-variant)' }}>EMP00{i + 1}</div>
            </div>
            <span style={{ minWidth: 44, minHeight: 44, borderRadius: 10, background: 'var(--m3-outline-variant)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>—</span>
          </div>
        ))}
      </div>
      <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 12, opacity: 0.65 }} disabled>
        No changes to save
      </button>
    </MobilePrototypeShell>
  )
}

export function PrototypeSalary() {
  return (
    <MobilePrototypeShell activeNav="salary" title="Salary" subtitle="Dec 2026 · Head Office (HQ)">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 40, minHeight: 40, padding: 0 }}><ChevronLeft size={18} /></button>
        <span style={{ fontWeight: 900, minWidth: 96, textAlign: 'center' }}>Dec 2026</span>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 40, minHeight: 40, padding: 0 }}><ChevronRight size={18} /></button>
      </div>
      <div className="m3-kpi" style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="m3-kpi__label">Outstanding</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--m3-on-surface-variant)' }}>43% paid</span>
        </div>
        <div className="m3-kpi__value" style={{ color: 'var(--m3-error)' }}>₹46,153.85</div>
        <div className="m3-progress"><span style={{ width: '43%' }} /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginTop: 8 }}>
          <span>Payable <strong>₹79,269</strong></span>
          <span>Paid <strong style={{ color: 'var(--m3-teal)' }}>₹34,115</strong></span>
        </div>
      </div>
      <div className="m3-list">
        {[
          { name: 'Farhan', amt: '₹22,576.92', badge: 'Unpaid', c: '#d97706' },
          { name: 'Santanu Maity', amt: '₹22,576.92', badge: 'Paid', c: 'var(--m3-teal)' },
          { name: 'Nishikant', amt: '₹8,461.54', badge: 'Bal ₹0', c: '#f87171' },
        ].map(row => (
          <div key={row.name} className="m3-list-row">
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800 }}>{row.name}</div>
              <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: row.c }}>{row.badge}</span>
            </div>
            <strong style={{ color: 'var(--m3-teal)', fontVariantNumeric: 'tabular-nums' }}>{row.amt}</strong>
          </div>
        ))}
      </div>
    </MobilePrototypeShell>
  )
}

export function PrototypeReports() {
  const rows = [
    { icon: Wallet, label: 'Salary sheet', c: '#00A651' },
    { icon: Calendar, label: 'Attendance report', c: '#2563EB' },
    { icon: IndianRupee, label: 'Day amounts', c: '#0891B2' },
    { icon: FileSpreadsheet, label: 'Advances register', c: '#7C3AED' },
    { icon: ClipboardList, label: 'Attendance types', c: '#D97706' },
    { icon: Download, label: 'Full pack', c: '#94A3B8' },
  ]
  return (
    <MobilePrototypeShell activeNav="more" title="Reports" subtitle="Excel exports · Dec 2026">
      <div className="m3-field">
        <label>Workspace</label>
        <select style={{ width: '100%', minHeight: 48, borderRadius: 12, border: '1px solid var(--m3-outline)', background: 'var(--m3-surface-container)', color: 'inherit', padding: '0 14px', fontWeight: 700 }}>
          <option>Head Office (HQ)</option>
        </select>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
        <FilterMini label="Month" value="December" />
        <FilterMini label="Year" value="2026" />
      </div>
      <div className="m3-list">
        {rows.map(r => (
          <div key={r.label} style={{ padding: '12px 16px', borderBottom: '1px solid var(--m3-outline-variant)' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ width: 40, height: 40, borderRadius: 10, background: `${r.c}22`, color: r.c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <r.icon size={20} />
              </span>
              <span style={{ flex: 1, fontWeight: 800, fontSize: '0.9375rem' }}>{r.label}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, paddingLeft: 52 }}>
              <button type="button" className="m3-btn m3-btn--primary" style={{ minHeight: 36, fontSize: '0.75rem', flex: 1 }}><Download size={14} /> Save</button>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ minHeight: 36, fontSize: '0.75rem', width: 44, padding: 0 }} aria-label="Share"><Share2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </MobilePrototypeShell>
  )
}

function FilterMini({ label, value }: { label: string; value: string }) {
  return (
    <div className="m3-field" style={{ marginBottom: 0 }}>
      <label>{label}</label>
      <select style={{ width: '100%', minHeight: 44, borderRadius: 12, border: '1px solid var(--m3-outline)', background: 'var(--m3-surface-container)', color: 'inherit', padding: '0 12px' }}>
        <option>{value}</option>
      </select>
    </div>
  )
}

export function PrototypeSettings() {
  return (
    <MobilePrototypeShell activeNav="more" title="Settings" subtitle="Account & workspace">
      <p className="m3-section-label">Account</p>
      <div className="m3-list" style={{ marginBottom: 16 }}>
        <SettingsRow icon={<User size={18} />} title="My profile" sub="Name, email, security" />
      </div>
      <p className="m3-section-label">Workspace</p>
      <div className="m3-list" style={{ marginBottom: 16 }}>
        <SettingsRow icon={<Building2 size={18} />} title="Company & sites" sub="Sites and members" />
        <SettingsRow icon={<ClipboardList size={18} />} title="Attendance types" sub="Codes and rules" />
      </div>
      <p className="m3-section-label">Preferences</p>
      <div className="m3-list">
        <SettingsRow icon={<Palette size={18} />} title="Appearance" sub="Theme and density" />
        <SettingsRow icon={<Smartphone size={18} />} title="App updates" sub="Version 1.0.7" />
      </div>
    </MobilePrototypeShell>
  )
}

function SettingsRow({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <div className="m3-list-row">
      <span style={{ color: 'var(--m3-teal)' }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--m3-on-surface-variant)' }}>{sub}</div>
      </div>
      <Chevron size={18} color="var(--m3-on-surface-variant)" />
    </div>
  )
}