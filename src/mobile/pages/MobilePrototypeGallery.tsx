import { useMemo, useState } from 'react'
import {
  DEFAULT_SCREEN_BY_ROLE,
  PROTOTYPE_SCREENS_V3,
  ROLE_LABELS,
  screensForRole,
  type PrototypeRole,
  type PrototypeScreenId,
} from '../screens/prototypes/v3/registry'

const WIDTHS = [320, 360, 393, 430] as const

export function MobilePrototypeGallery() {
  const [role, setRole] = useState<Exclude<PrototypeRole, 'shared'> | 'shared'>('admin')
  const [screen, setScreen] = useState<PrototypeScreenId>('admin-dashboard')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [frameW, setFrameW] = useState<number>(393)

  const list = useMemo(() => screensForRole(role), [role])

  const src = `/dev/mobile-preview?screen=${encodeURIComponent(screen)}&theme=${theme}&width=${frameW}`

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#05080c', fontFamily: 'Inter, system-ui' }}>
      <aside
        style={{
          width: 280,
          flexShrink: 0,
          padding: 16,
          borderRight: '1px solid #253244',
          color: '#f1f5f9',
          fontSize: 13,
          overflowY: 'auto',
        }}
      >
        <h1 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 6px' }}>Mobile prototype V3</h1>
        <p style={{ margin: '0 0 16px', opacity: 0.75, lineHeight: 1.4 }}>
          Three-role unified gallery · iframe preview · not wired to production routes.
        </p>
        <p style={{ fontSize: 11, opacity: 0.6, marginBottom: 12 }}>
          Capture URL:<br />
          <code style={{ wordBreak: 'break-all' }}>{src}&amp;capture=1</code>
        </p>

        <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>Role</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 16 }}>
          {(['admin', 'employee', 'platform', 'shared'] as const).map(r => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRole(r)
                if (r !== 'shared') setScreen(DEFAULT_SCREEN_BY_ROLE[r])
                else setScreen('login-admin')
              }}
              style={{
                textAlign: 'left',
                padding: '8px 10px',
                borderRadius: 8,
                border: role === r ? '2px solid #14b8a6' : '1px solid #253244',
                background: role === r ? '#14b8a622' : '#151d29',
                color: '#f1f5f9',
                fontWeight: role === r ? 800 : 500,
                cursor: 'pointer',
              }}
            >
              {ROLE_LABELS[r]}
            </button>
          ))}
        </div>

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
                border: theme === t ? '2px solid #14b8a6' : '1px solid #253244',
                background: '#151d29',
                color: '#f1f5f9',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>Viewport width</label>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 16 }}>
          {WIDTHS.map(w => (
            <button
              key={w}
              type="button"
              onClick={() => setFrameW(w)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: frameW === w ? '2px solid #14b8a6' : '1px solid #253244',
                background: '#151d29',
                color: '#f1f5f9',
                fontWeight: frameW === w ? 800 : 500,
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {w}px
            </button>
          ))}
        </div>

        <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>Screen ({list.length})</label>
        {list.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScreen(s.id)}
            style={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              padding: '8px 10px',
              marginBottom: 3,
              borderRadius: 8,
              border: 'none',
              background: screen === s.id ? '#14b8a622' : 'transparent',
              color: screen === s.id ? '#5eead4' : '#94a3b8',
              fontWeight: screen === s.id ? 800 : 500,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            {s.group ? `${s.group} · ` : ''}{s.label}
          </button>
        ))}
        <p style={{ fontSize: 10, opacity: 0.5, marginTop: 12 }}>
          Registry total: {PROTOTYPE_SCREENS_V3.length} screens
        </p>
      </aside>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div
          style={{
            width: frameW,
            height: 852,
            borderRadius: 28,
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
            border: '1px solid #253244',
            background: '#0b1018',
            transition: 'width 0.15s ease',
          }}
        >
          <iframe
            title="Attivro mobile prototype"
            src={src}
            width={frameW}
            height={852}
            style={{ border: 0, display: 'block' }}
          />
        </div>
      </div>
    </div>
  )
}