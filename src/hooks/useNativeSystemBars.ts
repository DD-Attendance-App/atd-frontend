import { useEffect } from 'react'
import { syncSystemBarsStyle, type SystemBarAppearance } from '../lib/native-shell'
import { isNativeApp } from '../lib/platform'

/** Keep status / navigation bar icon contrast in sync with the active screen chrome. */
export function useNativeSystemBars(appearance: SystemBarAppearance) {
  useEffect(() => {
    if (!isNativeApp()) return
    void syncSystemBarsStyle(appearance)
  }, [appearance])
}