import type { ReactNode } from 'react'
import { Check, Monitor, Moon, RotateCcw, Sun } from 'lucide-react'
import { useTheme, type Density, type MotionPref, type TextScale, type ThemeMode } from '../../../lib/theme'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Div, M3Muted } from '../../components/ui-helpers'

export function AppearanceMobileContent() {
  const {
    theme, resolved, setTheme, density, setDensity, textScale, setTextScale, motion, setMotion, resetViewing,
  } = useTheme()
  useMobileChrome({ title: 'Appearance', subtitle: 'Saved on this device' })

  return (
    <>
      <M3Muted style={{ marginBottom: 12 }}>Viewing · {resolved} · {density} · text {textScale}</M3Muted>
      <SegmentBlock label="Theme" onReset={resetViewing}>
        {(['light', 'dark', 'system'] as ThemeMode[]).map(t => (
          <RadioRow key={t} active={theme === t} onClick={() => setTheme(t)} label={t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'System'} icon={t === 'light' ? <Sun size={18} /> : t === 'dark' ? <Moon size={18} /> : <Monitor size={18} />} />
        ))}
      </SegmentBlock>
      <p className="m3-section-label">Density</p>
      <M3Div className="m3-segment" style={{ marginBottom: 12 }}>
        {(['compact', 'comfortable', 'spacious'] as Density[]).map(d => (
          <button key={d} type="button" className={density === d ? 'is-active' : ''} onClick={() => setDensity(d)}>{d}</button>
        ))}
      </M3Div>
      <p className="m3-section-label">Text size</p>
      <M3Div className="m3-segment" style={{ marginBottom: 12 }}>
        {(['sm', 'md', 'lg'] as TextScale[]).map(t => (
          <button key={t} type="button" className={textScale === t ? 'is-active' : ''} onClick={() => setTextScale(t)}>{t === 'sm' ? 'Small' : t === 'md' ? 'Medium' : 'Large'}</button>
        ))}
      </M3Div>
      <p className="m3-section-label">Motion</p>
      <M3Div className="m3-list m3-radio-list" style={{ marginBottom: 12 }}>
        {(['full', 'reduced'] as MotionPref[]).map(m => (
          <button key={m} type="button" className={motion === m ? 'is-active' : ''} onClick={() => setMotion(m)}>
            <span className="m3-radio-dot" />
            <span>{m === 'full' ? 'Full motion' : 'Reduced motion'}</span>
          </button>
        ))}
      </M3Div>
      <M3Div className="m3-preview-mini">
        <strong>Preview</strong>
        <M3Div className="m3-surface-card" style={{ marginTop: 8, padding: 10 }}>
          <M3Div style={{ fontWeight: 700 }}>Sample card</M3Div>
          <M3Muted>{resolved} theme · {density} density</M3Muted>
        </M3Div>
      </M3Div>
    </>
  )
}

function SegmentBlock({ label, onReset, children }: { label: string; onReset: () => void; children: ReactNode }) {
  return (
    <>
      <M3Div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <p className="m3-section-label" style={{ margin: 0 }}>{label}</p>
        <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto', minHeight: 36 }} onClick={onReset}><RotateCcw size={14} /> Reset</button>
      </M3Div>
      <M3Div className="m3-list m3-radio-list" style={{ marginBottom: 12 }}>{children}</M3Div>
    </>
  )
}

function RadioRow({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon?: ReactNode }) {
  return (
    <button type="button" className={active ? 'is-active' : ''} onClick={onClick}>
      <span className="m3-radio-dot" />
      {icon}
      <span style={{ flex: 1, textAlign: 'left' }}>{label}</span>
      {active && <Check size={18} color="var(--m3-primary)" />}
    </button>
  )
}