import { useState } from 'react'
import { PROTOTYPE_SCREENS, type PrototypeScreenId } from '../screens/prototypes/v2/registry'

const FRAME_W = 393
const FRAME_H = 852

export function MobilePrototypeGallery() {
  const [screen, setScreen] = useState<PrototypeScreenId>('login')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  const src = `/dev/mobile-preview?screen=${encodeURIComponent(screen)}&theme=${theme}`

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#05080c', fontFamily: 'Inter, system-ui' }}>
      <aside
        style={{
          width: 260,
          flexShrink: 0,
          padding: 16,
          borderRight: '1px solid #253244',
          color: '#f1f5f9',
          fontSize: 13,
          overflowY: 'auto',
        }}
      >
        <h1 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 6px' }}>Mobile prototype V2</h1>
        <p style={{ margin: '0 0 16px', opacity: 0.75, lineHeight: 1.4 }}>
          Revision gate — iframe-isolated 393×852. Not in production.
        </p>
        <p style={{ fontSize: 11, opacity: 0.6, marginBottom: 16 }}>
          Standalone capture URL (exact size):<br />
          <code style={{ wordBreak: 'break-all' }}>{src}&amp;capture=1</code>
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
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 700 }}>Screen</label>
        {PROTOTYPE_SCREENS.map(s => (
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
            {s.label}
          </button>
        ))}
      </aside>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div
          style={{
            width: FRAME_W,
            height: FRAME_H,
            borderRadius: 28,
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(0,0,0,0.65)',
            border: '1px solid #253244',
            background: '#0b1018',
          }}
        >
          <iframe
            title="Attivro mobile prototype"
            src={src}
            width={FRAME_W}
            height={FRAME_H}
            style={{ border: 0, display: 'block' }}
          />
        </div>
      </div>
    </div>
  )
}