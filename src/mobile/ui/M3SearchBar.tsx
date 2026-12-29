import { Search } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  'aria-label'?: string
  trailing?: ReactNode
}

export function M3SearchBar({ value, onChange, placeholder = 'Search', trailing, ...rest }: Props) {
  return (
    <div className="m3-search">
      <Search size={18} aria-hidden />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={rest['aria-label'] ?? placeholder}
        onChange={e => onChange(e.target.value)}
      />
      {trailing}
    </div>
  )
}