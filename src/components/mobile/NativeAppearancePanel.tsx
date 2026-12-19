import type { ReactNode } from 'react'
import { Check, Monitor, Moon, MoveVertical, RotateCcw, Sun, Type, Zap } from 'lucide-react'
import {
  useTheme,
  type Density,
  type MotionPref,
  type TextScale,
  type ThemeMode,
} from '../../hooks/useTheme'

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

const DENSITY_OPTIONS: { value: Density; label: string }[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
]

const TEXT_OPTIONS: { value: TextScale; label: string }[] = [
  { value: 'sm', label: 'Small text' },
  { value: 'md', label: 'Medium text' },
  { value: 'lg', label: 'Large text' },
]

const MOTION_OPTIONS: { value: MotionPref; label: string }[] = [
  { value: 'full', label: 'Full motion' },
  { value: 'reduced', label: 'Reduced motion' },
]

function PrefBlock({
  title,
  extra,
  children,
}: {
  title: string
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="m-pref-block">
      <div className="m-pref-block__head">
        <span className="m-pref-block__title">{title}</span>
        {extra}
      </div>
      {children}
    </section>
  )
}

function PrefOption({
  active,
  label,
  onClick,
  icon,
}: {
  active: boolean
  label: string
  onClick: () => void
  icon?: ReactNode
}) {
  return (
    <button
      type="button"
      className={`m-pref-option${active ? ' is-active' : ''}`}
      onClick={onClick}
      aria-pressed={active}
    >
      {icon && <span className="m-pref-option__icon">{icon}</span>}
      <span className="m-pref-option__label">{label}</span>
      {active && <Check size={18} color="var(--green-primary)" aria-hidden />}
    </button>
  )
}

export function NativeAppearancePanel() {
  const {
    theme, resolved, setTheme,
    density, setDensity,
    textScale, setTextScale,
    motion, setMotion,
    resetViewing,
  } = useTheme()

  return (
    <>
      <p className="m-pref-meta">
        Viewing · {resolved} · {density} · text {textScale}
      </p>

      <PrefBlock
        title="Theme"
        extra={(
          <button type="button" className="btn btn--ghost btn--sm" onClick={resetViewing}>
            <RotateCcw size={14} /> Reset
          </button>
        )}
      >
        <div className="m-pref-segment">
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <PrefOption
              key={value}
              active={theme === value}
              label={label}
              icon={<Icon size={18} />}
              onClick={() => setTheme(value)}
            />
          ))}
        </div>
      </PrefBlock>

      <PrefBlock title="Density">
        <div className="m-pref-segment">
          {DENSITY_OPTIONS.map(({ value, label }) => (
            <PrefOption
              key={value}
              active={density === value}
              label={label}
              icon={<MoveVertical size={16} />}
              onClick={() => setDensity(value)}
            />
          ))}
        </div>
      </PrefBlock>

      <PrefBlock title="Text size">
        <div className="m-pref-segment">
          {TEXT_OPTIONS.map(({ value, label }) => (
            <PrefOption
              key={value}
              active={textScale === value}
              label={label}
              icon={<Type size={16} />}
              onClick={() => setTextScale(value)}
            />
          ))}
        </div>
      </PrefBlock>

      <PrefBlock title="Motion">
        <div className="m-pref-segment">
          {MOTION_OPTIONS.map(({ value, label }) => (
            <PrefOption
              key={value}
              active={motion === value}
              label={label}
              icon={<Zap size={16} />}
              onClick={() => setMotion(value)}
            />
          ))}
        </div>
      </PrefBlock>
    </>
  )
}