import type { FormEventHandler, ReactNode } from 'react'
import { X } from 'lucide-react'
import { ModalPortal } from './ModalPortal'
import { useModalNativeBack } from '../hooks/useModalNativeBack'
import { requestModalClose } from '../lib/guarded-close'

type Props = {
  open: boolean
  onClose: () => void
  dirty?: boolean
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  ariaLabel?: string
  asForm?: boolean
  onSubmit?: FormEventHandler<HTMLFormElement>
}

export function ModalSheetFrame({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide,
  ariaLabel,
  asForm,
  onSubmit,
  dirty,
}: Props) {
  useModalNativeBack(open, onClose, { dirty })
  if (!open) return null

  const tryClose = () => requestModalClose(onClose, dirty)

  const panelClass = `modal-sheet__panel${wide ? ' modal-sheet__panel--wide' : ''}`
  const inner = (
    <>
      <div className="modal-sheet__head">
        <div>
          <div className="modal-sheet__title">{title}</div>
          {subtitle && <div className="modal-sheet__sub">{subtitle}</div>}
        </div>
        <button type="button" className="btn btn--ghost btn--sm" aria-label="Close" onClick={tryClose}>
          <X size={18} />
        </button>
      </div>
      <div className="modal-sheet__body">{children}</div>
      {footer && <div className="modal-sheet__foot">{footer}</div>}
    </>
  )

  return (
    <ModalPortal>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={ariaLabel ?? title}>
        <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={tryClose} />
        {asForm ? (
          <form className={panelClass} onSubmit={onSubmit}>
            {inner}
          </form>
        ) : (
          <div className={panelClass}>{inner}</div>
        )}
      </div>
    </ModalPortal>
  )
}