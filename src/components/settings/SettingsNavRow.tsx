import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { NavLink } from 'react-router-dom'

type Props = {
  to: string
  icon: ReactNode
  title: string
  description?: string
}

export function SettingsNavRow({ to, icon, title, description }: Props) {
  return (
    <NavLink to={to} className="settings-nav-row">
      <span className="settings-nav-row__icon" aria-hidden>{icon}</span>
      <span className="settings-nav-row__text">
        <span className="settings-nav-row__title">{title}</span>
        {description && <span className="settings-nav-row__desc">{description}</span>}
      </span>
      <ChevronRight size={18} className="settings-nav-row__chev" aria-hidden />
    </NavLink>
  )
}