const LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

type Props = {
  selected: number[]
  onToggle: (weekday: number) => void
  disabled?: boolean
  labels?: readonly string[]
}

export function M3WeekdayStrip({ selected, onToggle, disabled, labels = LABELS }: Props) {
  return (
    <div className="m3-weekstrip" role="group" aria-label="Weekly offs">
      {labels.map((label, weekday) => {
        const on = selected.includes(weekday)
        return (
          <button
            key={label}
            type="button"
            disabled={disabled}
            className={`m3-weekstrip__day${on ? ' is-on' : ''}`}
            aria-pressed={on}
            onClick={() => onToggle(weekday)}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}