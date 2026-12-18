import { useMemo } from 'react'

function initialsFrom(name?: string | null, email?: string | null): string {
  const src = name?.trim() || email?.split('@')[0]?.trim() || '?'
  const parts = src.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return src.slice(0, 2).toUpperCase()
}

type Props = {
  name?: string | null
  email?: string | null
  className?: string
  size?: 'sm' | 'md'
}

export function AccountAvatar({ name, email, className = '', size = 'sm' }: Props) {
  const initials = useMemo(() => initialsFrom(name, email), [name, email])
  return (
    <span
      className={`account-avatar account-avatar--${size}${className ? ` ${className}` : ''}`}
      aria-hidden
    >
      {initials}
    </span>
  )
}