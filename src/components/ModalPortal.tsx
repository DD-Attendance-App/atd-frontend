import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'

/** Renders modals on `document.body` so they scroll above the mobile app shell. */
export function ModalPortal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null
  return createPortal(children, document.body)
}