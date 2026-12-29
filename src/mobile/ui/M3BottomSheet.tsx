import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { isAndroidSheet, NativeSheetPortal } from '../components/NativeSheetPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'

type Props = {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function M3BottomSheet({ title, subtitle, onClose, children, footer }: Props) {
  useModalNativeBack(true, onClose)
  const android = isAndroidSheet()
  return (
    <NativeSheetPortal title={title} onClose={onClose}>
      <div className="m3-sheet-scrim">
        <button type="button" className="m3-sheet-scrim__hit" tabIndex={android ? -1 : undefined} aria-label={android ? "Dismiss sheet" : "Close"} onClick={onClose} />
        <div className="m3-sheet m3-sheet--raised" {...(!android && { role: 'dialog', 'aria-modal': true, 'aria-label': title })}>
          <div className="m3-sheet__handle" />
          <div className="m3-sheet__head">
            <div>
              <div className="m3-sheet__title">{title}</div>
              {subtitle && <p className="m3-sheet__sub">{subtitle}</p>}
            </div>
            <button type="button" className="m3-icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
          <div className="m3-sheet__body">{children}</div>
          {footer && <div className="m3-sheet__foot">{footer}</div>}
        </div>
      </div>
    </NativeSheetPortal>
  )
}
