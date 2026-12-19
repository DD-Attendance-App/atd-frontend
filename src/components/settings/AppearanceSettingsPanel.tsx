import type { ReactNode } from 'react'
import {
  Check, Minimize2, Monitor, Moon, MoveVertical, RotateCcw, Sun, Type, Zap,
} from 'lucide-react'
import {
  useTheme,
  type Density,
  type MotionPref,
  type TextScale,
  type ThemeMode,
} from '../../hooks/useTheme'

const THEME_OPTIONS: { value: ThemeMode; label: string; desc: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', desc: 'Bright surfaces, high contrast', icon: Sun },
  { value: 'dark', label: 'Dark', desc: 'Low-light friendly', icon: Moon },
  { value: 'system', label: 'System', desc: 'Follow device setting', icon: Monitor },
]

const DENSITY_OPTIONS: { value: Density; label: string; desc: string }[] = [
  { value: 'compact', label: 'Compact', desc: 'Tighter spacing — more on screen' },
  { value: 'comfortable', label: 'Comfortable', desc: 'Balanced padding & gaps' },
  { value: 'spacious', label: 'Spacious', desc: 'Roomier cards and controls' },
]

const TEXT_OPTIONS: { value: TextScale; label: string; desc: string }[] = [
  { value: 'sm', label: 'Small', desc: '13px base — denser text' },
  { value: 'md', label: 'Medium', desc: '14px base — default' },
  { value: 'lg', label: 'Large', desc: '15.5px base — easier reading' },
]

const MOTION_OPTIONS: { value: MotionPref; label: string; desc: string }[] = [
  { value: 'full', label: 'Full motion', desc: 'Page enter, hover & load animations' },
  { value: 'reduced', label: 'Reduced', desc: 'Minimal motion for focus / a11y' },
]

function ChoiceRow({
  active,
  title,
  desc,
  onClick,
  icon,
}: {
  active: boolean
  title: string
  desc: string
  onClick: () => void
  icon?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`appearance-choice${active ? ' is-active' : ''}`}
    >
      {icon && <div className="appearance-choice__icon">{icon}</div>}
      <div className="appearance-choice__text">
        <div className="appearance-choice__title">{title}</div>
        <div className="appearance-choice__desc">{desc}</div>
      </div>
      {active && <Check size={16} color="var(--green-primary)" aria-hidden />}
    </button>
  )
}

export function AppearanceSettingsPanel() {
  const {
    theme, resolved, setTheme,
    density, setDensity,
    textScale, setTextScale,
    motion, setMotion,
    resetViewing,
  } = useTheme()

  return (
    <div className="pref-settings pref-settings--grid stagger">
      <div className="panel glass-card pref-section pref-section--span">
        <div className="pref-section__head">
          <span>Theme</span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={resetViewing}>
            <RotateCcw size={14} /> Reset view
          </button>
        </div>
        <p className="pref-section__meta">
          Viewing · {resolved} · {density} · text {textScale}
        </p>
        <div className="pref-section__body appearance-stack pref-theme-stack">
          {THEME_OPTIONS.map(({ value, label, desc, icon: Icon }) => (
            <ChoiceRow
              key={value}
              active={theme === value}
              title={label}
              desc={desc}
              onClick={() => setTheme(value)}
              icon={<Icon size={18} />}
            />
          ))}
        </div>
      </div>

      <div className="panel glass-card pref-section">
        <div className="pref-section__head">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Minimize2 size={12} aria-hidden /> Density
          </span>
        </div>
        <div className="pref-section__body appearance-stack">
          {DENSITY_OPTIONS.map(({ value, label, desc }) => (
            <ChoiceRow
              key={value}
              active={density === value}
              title={label}
              desc={desc}
              onClick={() => setDensity(value)}
              icon={<MoveVertical size={16} />}
            />
          ))}
        </div>
      </div>

      <div className="panel glass-card pref-section">
        <div className="pref-section__head">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Type size={12} aria-hidden /> Text size
          </span>
        </div>
        <div className="pref-section__body">
          <div className="appearance-pills">
            {TEXT_OPTIONS.map(({ value, label, desc }) => {
              const active = textScale === value
              return (
                <button
                  key={value}
                  type="button"
                  className={`appearance-pill${active ? ' is-active' : ''}`}
                  onClick={() => setTextScale(value)}
                  title={desc}
                >
                  <span className="appearance-pill__label" data-size={value}>{label}</span>
                  <span className="appearance-pill__hint">{desc}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="panel glass-card pref-section">
        <div className="pref-section__head">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Zap size={12} aria-hidden /> Motion
          </span>
        </div>
        <div className="pref-section__body appearance-stack">
          {MOTION_OPTIONS.map(({ value, label, desc }) => (
            <ChoiceRow
              key={value}
              active={motion === value}
              title={label}
              desc={desc}
              onClick={() => setMotion(value)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}