import type { ReactNode } from 'react'
import { NativeMobileAppProvider } from './NativeMobileAppProvider'
import { isNativeMobileV3 } from './useNativeMobileV3'
import { MobileAuthShell } from '../components/MobileShell'
import '../styles/m3-form-bridge.css'

/** Wraps auth flows in M3 shell when running in Capacitor. */
export function NativeAuthV3Shell({ children }: { children: ReactNode }) {
  if (!isNativeMobileV3()) return children
  return (
    <NativeMobileAppProvider>
      <MobileAuthShell mode="app">{children}</MobileAuthShell>
    </NativeMobileAppProvider>
  )
}