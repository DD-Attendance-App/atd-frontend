import { useEffect } from 'react'
import { requestModalClose } from '../lib/guarded-close'
import { pushNativeBackHandler } from '../lib/native-back'

type Options = {
  dirty?: boolean
  dirtyMessage?: string
}

/** Close an open modal/sheet when the Android back button is pressed. */
export function useModalNativeBack(open: boolean, onClose: () => void, options?: Options) {
  const dirty = options?.dirty ?? false
  const dirtyMessage = options?.dirtyMessage

  useEffect(() => {
    if (!open) return
    return pushNativeBackHandler(() => {
      requestModalClose(onClose, dirty, dirtyMessage)
      return true
    })
  }, [open, onClose, dirty, dirtyMessage])
}