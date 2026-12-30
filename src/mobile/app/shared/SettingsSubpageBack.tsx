import { Link, useInRouterContext } from 'react-router-dom'

type Props = {
  to?: string
  label?: string
}

/** Mobile settings drill-in: explicit back to hub (system back still works via shell). */
export function SettingsSubpageBack({ to = '/admin/settings', label = 'Settings' }: Props) {
  const inRouter = useInRouterContext()
  if (!inRouter) return null
  return (
    <Link
      to={to}
      className="m3-btn m3-btn--ghost"
      style={{ width: 'auto', marginBottom: 12, minHeight: 36, alignSelf: 'flex-start' }}
    >
      ← {label}
    </Link>
  )
}