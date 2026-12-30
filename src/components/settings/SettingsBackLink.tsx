import { ArrowLeft } from 'lucide-react'
import { Link, useInRouterContext } from 'react-router-dom'

type Props = {
  to: string
  className?: string
}

/** Consistent “Back to Settings” control on settings subpages (desktop web). */
export function SettingsBackLink({ to, className = 'btn btn--ghost btn--sm' }: Props) {
  const inRouter = useInRouterContext()
  if (!inRouter) return null
  return (
    <Link to={to} className={className}>
      <ArrowLeft size={16} aria-hidden />
      Settings
    </Link>
  )
}