import { Link } from 'react-router-dom'
import { AccountAvatar } from '../ui/AccountAvatar'

type Props = {
  name?: string | null
  subtitle: string
  profileHref: string
}

export function SettingsUserCard({ name, subtitle, profileHref }: Props) {
  return (
    <Link to={profileHref} className="panel glass-card settings-user-card">
      <AccountAvatar name={name} size="md" />
      <div className="settings-user-card__text">
        <span className="settings-user-card__name">{name || 'Account'}</span>
        <span className="settings-user-card__sub">{subtitle}</span>
      </div>
    </Link>
  )
}