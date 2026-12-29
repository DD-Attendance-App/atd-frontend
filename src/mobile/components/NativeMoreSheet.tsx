import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { M3BottomSheet } from '../ui/M3BottomSheet'
import { isAndroidSheet, NativeSheetPortal } from './NativeSheetPortal'

type Props = { onClose: () => void; children: ReactNode }

export function NativeMoreSheet({ onClose, children }: Props) {
  if (isAndroidSheet()) {
    return <M3BottomSheet title="More" onClose={onClose}><div className="at-menu">{children}</div></M3BottomSheet>
  }
  return <LegacyMoreSheet onClose={onClose}>{children}</LegacyMoreSheet>
}

function LegacyMoreSheet({ onClose, children }: Props) {
  useModalNativeBack(true, onClose)
  return (
    <NativeSheetPortal title="More" onClose={onClose}>
      <div className="m3-sheet-scrim">
        <div className="m3-sheet" role="dialog" aria-label="More">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <strong>More</strong>
            <button type="button" className="m3-icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
          {children}
        </div>
      </div>
    </NativeSheetPortal>
  )
}
