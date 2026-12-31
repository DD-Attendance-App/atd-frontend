import type { ComponentType } from 'react'
import { useMobileShellUi } from './mobile-shell-ui'

type Props = {
  mobile: ComponentType
  desktop: ComponentType
}

/** Renders mobile V3 content in Capacitor and mobile browser; desktop on wide web. */
export function NativePageSwitch({ mobile: Mobile, desktop: Desktop }: Props) {
  if (useMobileShellUi()) return <Mobile />
  return <Desktop />
}