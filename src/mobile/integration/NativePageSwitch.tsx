import type { ComponentType } from 'react'
import { useNativeMobileV3 } from './useNativeMobileV3'

type Props = {
  mobile: ComponentType
  desktop: ComponentType
}

/** Renders mobile V3 content in Capacitor; desktop component in browser. */
export function NativePageSwitch({ mobile: Mobile, desktop: Desktop }: Props) {
  if (useNativeMobileV3()) return <Mobile />
  return <Desktop />
}