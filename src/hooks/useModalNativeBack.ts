import { useEffect } from 'react'
import { pushNativeBackHandler } from '../lib/native-back'

/** Close an open modal/sheet when the Android back button is pressed. */
export function useModalNativeBack(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    return pushNativeBackHandler(() => {
      onClose()
      return true
    })
  }, [open, onClose])
}