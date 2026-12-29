type Props = {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
  disabled?: boolean
}

export function M3Switch({ checked, onChange, label, description, disabled }: Props) {
  return (
    <label className={`m3-switch-row${disabled ? ' is-disabled' : ''}`}>
      <span className="m3-switch-row__copy">
        <span className="m3-switch-row__label">{label}</span>
        {description && <span className="m3-switch-row__desc">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className={`m3-switch${checked ? ' is-on' : ''}`}
        onClick={() => { if (!disabled) onChange(!checked) }}
      >
        <span className="m3-switch__thumb" />
      </button>
    </label>
  )
}