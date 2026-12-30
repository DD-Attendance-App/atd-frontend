import { Link } from 'react-router-dom'
import { AccountAvatar } from '../ui/AccountAvatar'

type Props = {
  name?: string | null
  subtitle: string
  /** When set, the card links to profile. Omit when a separate “My profile” row exists. */
  profileHref?: string
}

export function SettingsUserCard({ name, subtitle, profileHref }: Props) {
  const body = (
    <>
      <AccountAvatar name={name} size="md" />
      <div className="settings-user-card__text">
        <span className="settings-user-card__name">{name || 'Account'}</span>
        <span className="settings-user-card__sub">{subtitle}</span>
      </div>
    </>
  )
  if (profileHref) {
    return (
      <Link to={profileHref} className="panel glass-card settings-user-card">
        {body}
      </Link>
    )
  }
  return <div className="panel glass-card settings-user-card settings-user-card--static">{body}</div>
}