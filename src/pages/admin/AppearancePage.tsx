import type { ReactNode } from 'react'
import {
  Check, Minimize2, Monitor, Moon, MoveVertical, RotateCcw, Sun, Type, Zap,
} from 'lucide-react'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import {
  useTheme,
  type Density,
  type MotionPref,
  type TextScale,
  type ThemeMode,
} from '../../hooks/useTheme'
import { AppUpdateSettingsPanel } from '../../components/updates/AppUpdateSettingsPanel'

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
      {active && <Check size={16} color="var(--green-primary)" />}
    </button>
  )
}

export function AppearancePage() {
  const {
    theme, resolved, setTheme,
    density, setDensity,
    textScale, setTextScale,
    motion, setMotion,
    resetViewing,
  } = useTheme()

  return (
    <PageStack style={{ maxWidth: 640 }}>
      <PageSticky>
        <PageHeader
          title="Appearance"
          subtitle={`Theme + viewing · ${resolved} · ${density} · text ${textScale}`}
          actions={
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetViewing}>
              <RotateCcw size={14} /> Reset view
            </button>
          }
        />
      </PageSticky>

      <div className="panel glass-card">
        <div className="panel__head">Theme</div>
        <div className="panel__body appearance-stack">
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

      <div className="panel glass-card">
        <div className="panel__head">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Minimize2 size={12} /> Density
          </span>
        </div>
        <div className="panel__body appearance-stack">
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

      <div className="panel">
        <div className="panel__head">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Type size={12} /> Text size
          </span>
        </div>
        <div className="panel__body">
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

      <div className="panel">
        <div className="panel__head">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Zap size={12} /> Motion
          </span>
        </div>
        <div className="panel__body appearance-stack">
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

      <AppUpdateSettingsPanel />

      <div className="panel glass-card">
        <div className="panel__body" style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
          Viewing prefs save on this device. Palette uses emerald + teal on ink slate for sharper contrast.
          Compact is default — switch Spacious / Large text if you want more room.
        </div>
      </div>
    </PageStack>
  )
}
