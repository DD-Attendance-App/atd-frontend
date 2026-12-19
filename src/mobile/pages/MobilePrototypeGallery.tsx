import { useMemo, useState } from 'react'
import '../styles/m3-tokens.css'
import {
  PrototypeAttendance,
  PrototypeDashboard,
  PrototypeLogin,
  PrototypeReports,
  PrototypeSalary,
  PrototypeSettings,
} from '../screens/prototypes'

const SCREENS = [
  { id: 'login', label: 'Login', render: PrototypeLogin },
  { id: 'dashboard', label: 'Dashboard', render: PrototypeDashboard },
  { id: 'attendance', label: 'Attendance', render: PrototypeAttendance },
  { id: 'salary', label: 'Salary', render: PrototypeSalary },
  { id: 'reports', label: 'Reports', render: PrototypeReports },
  { id: 'settings', label: 'Settings', render: PrototypeSettings },
] as const

export function MobilePrototypeGallery() {
  const [screen, setScreen] = useState<(typeof SCREENS)[number]['id']>('login')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  const Active = useMemo(() => SCREENS.find(s => s.id === screen)?.render ?? PrototypeLogin, [screen])

  return (
    <div className="proto-gallery-host" style={{ display: 'flex', minHeight: '100vh', background: '#0a0a0a' }}>
      <aside
        style={{
          width: 220,
          flexShrink: 0,
          padding: 16,
          borderRight: '1px solid #333',
          color: '#eee',
          fontFamily: 'system-ui',
          fontSize: 13,
        }}
      >
        <h1 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 8px' }}>Mobile prototypes</h1>
        <p style={{ margin: '0 0 16px', opacity: 0.7, lineHeight: 1.4 }}>
          Approval gate — not wired to production routes.
        </p>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>Theme</label>
        <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          {(['dark', 'light'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              style={{
                flex: 1,
                padding: '8px 0',
                borderRadius: 8,
                border: theme === t ? '2px solid #00a651' : '1px solid #444',
                background: '#111',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>Screen</label>
        {SCREENS.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScreen(s.id)}
            style={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              padding: '10px 12px',
              marginBottom: 4,
              borderRadius: 8,
              border: 'none',
              background: screen === s.id ? '#00a65122' : 'transparent',
              color: screen === s.id ? '#5fe09a' : '#ccc',
              fontWeight: screen === s.id ? 800 : 500,
              cursor: 'pointer',
            }}
          >
            {s.label}
          </button>
        ))}
      </aside>
      <div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 24 }}>
        <div
          style={{
            width: 393,
            height: 852,
            borderRadius: 24,
            overflow: 'hidden',
            boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
            border: '1px solid #333',
          }}
        >
          <div className="attivro-mobile-app" data-m3-theme={theme} style={{ height: '100%' }}>
            <Active />
          </div>
        </div>
      </div>
    </div>
  )
}