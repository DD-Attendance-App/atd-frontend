import type { InputHTMLAttributes, MouseEvent } from 'react'
import { formatDateLong } from '../lib/format'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> & {
  label?: string
  value: string
  onChange: (isoDate: string) => void
  hint?: boolean
}

function openPicker(el: HTMLInputElement | null) {
  if (!el || el.disabled || el.readOnly) return
  try {
    el.showPicker?.()
  } catch {
    /* ignore */
  }
}

/** Native date input: click anywhere on the box opens the picker */
export function DateField({
  label = 'Date',
  value,
  onChange,
  hint = true,
  className = '',
  ...rest
}: Props) {
  function onFieldClick(e: MouseEvent<HTMLInputElement>) {
    openPicker(e.currentTarget)
  }

  return (
    <div className={`field ${className}`.trim()}>
      {label && <label>{label}</label>}
      <div className="date-input-wrap">
        <input
          {...rest}
          type="date"
          className="date-input"
          value={value}
          onChange={e => onChange(e.target.value)}
          onClick={onFieldClick}
        />
      </div>
      {hint && value && (
        <span className="date-hint">Selected · {formatDateLong(value)}</span>
      )}
    </div>
  )
}

export function openDatePicker(el: HTMLInputElement | null) {
  openPicker(el)
}
