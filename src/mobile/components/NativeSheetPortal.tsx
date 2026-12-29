import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTheme } from '../../lib/theme'
import { androidUi } from '../../lib/android-ui'

export { androidUi as isAndroidSheet }

type Props = {
  title: string
  onClose: () => void
  children: ReactNode
}

export function NativeSheetPortal({ title, onClose, children }: Props) {
  const { resolved, density, textScale } = useTheme()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const android = androidUi()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    // The shell retains its pre-keyboard height. Only the sheet follows the visible area.
    const viewport = window.visualViewport
    const updateBounds = () => {
      const height = Math.min(window.innerHeight, viewport?.height ?? window.innerHeight)
      if (height <= 0) return
      dialog.style.top = `${viewport?.offsetTop ?? 0}px`
      dialog.style.height = `${height}px`
      const field = document.activeElement
      if (field instanceof HTMLElement && field.closest('.m3-sheet__body') && dialog.contains(field)) {
        field.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
    updateBounds()
    dialog.showModal()
    window.addEventListener('resize', updateBounds)
    viewport?.addEventListener('resize', updateBounds)
    viewport?.addEventListener('scroll', updateBounds)
    return () => {
      window.removeEventListener('resize', updateBounds)
      viewport?.removeEventListener('resize', updateBounds)
      viewport?.removeEventListener('scroll', updateBounds)
      dialog.close()
    }
  }, [android])

  if (typeof document === 'undefined') return null
  const theme = {
    className: 'attivro-mobile-app m3-overlay-root',
    'data-m3-theme': resolved,
    'data-m3-density': density,
    'data-m3-text': textScale,
  }
  return createPortal(
    android ? (
      <dialog
        {...theme}
        ref={dialogRef}
        aria-label={title}
        onCancel={event => {
          event.preventDefault()
          onClose()
        }}
      >
        {children}
      </dialog>
    ) : <div {...theme}>{children}</div>,
    document.body,
  )
}
