const DEFAULT_MSG = 'Discard unsaved changes?'

/** Close a modal/sheet; confirm when the form has unsaved edits. */
export function requestModalClose(onClose: () => void, dirty = false, message = DEFAULT_MSG) {
  if (dirty && !window.confirm(message)) return
  onClose()
}