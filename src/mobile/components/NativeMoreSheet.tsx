import type { ReactNode } from 'react'
import { M3BottomSheet } from '../ui/M3BottomSheet'
import { isAndroidSheet } from './NativeSheetPortal'

type Props = { onClose: () => void; children: ReactNode }

export function NativeMoreSheet({ onClose, children }: Props) {
  return (
    <M3BottomSheet title="More" onClose={onClose}>
      <div className={isAndroidSheet() ? 'at-menu' : 'm3-more-sheet'}>{children}</div>
    </M3BottomSheet>
  )
}
