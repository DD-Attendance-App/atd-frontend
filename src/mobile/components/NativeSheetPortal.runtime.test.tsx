import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerNativeBackNavigation } from '../../lib/native-back'
import { M3BottomSheet } from '../ui/M3BottomSheet'
import { NativeMoreSheet } from './NativeMoreSheet'

const back = vi.hoisted(() => ({ press: () => {} }))
vi.mock('@capacitor/app', () => ({
  App: { addListener: (_event: string, handler: (event: { canGoBack: boolean }) => void) => {
    back.press = () => handler({ canGoBack: true })
  } },
}))
vi.mock('../../lib/platform', () => ({ isNativeApp: () => true }))
vi.mock('../../lib/theme', () => ({
  useTheme: () => ({ resolved: 'dark', density: 'compact', textScale: 'lg' }),
}))

const html = document.documentElement
const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.open = true
})
const close = vi.fn()
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = showModal
  HTMLDialogElement.prototype.close = close
  vi.clearAllMocks()
})
afterEach(() => {
  cleanup()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  html.removeAttribute('data-native')
  html.removeAttribute('data-native-android')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Android sheets', () => {
  it('tracks the visible viewport and releases listeners when the sheet closes', () => {
    html.dataset.native = 'true'
    html.dataset.nativeAndroid = 'true'
    const viewport = Object.assign(new EventTarget(), { height: 680, offsetTop: 0 })
    vi.stubGlobal('visualViewport', viewport)
    vi.stubGlobal('innerHeight', 680)
    const onClose = vi.fn()
    const view = render(
      <M3BottomSheet title="Date range" onClose={onClose} footer={<button>Apply range</button>}>
        <input aria-label="From" />
      </M3BottomSheet>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Date range' }) as HTMLDialogElement
    expect(dialog.parentElement).toBe(document.body)
    expect(dialog.dataset.m3Theme).toBe('dark')
    expect(dialog.style.height).toBe('680px')
    expect(screen.getByRole('button', { name: 'Apply range' }).closest('.m3-sheet__foot')).toBeTruthy()
    viewport.height = 380
    viewport.dispatchEvent(new Event('resize'))
    viewport.offsetTop = 24
    viewport.dispatchEvent(new Event('scroll'))
    expect(dialog.style.height).toBe('380px')
    expect(dialog.style.top).toBe('24px')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss sheet' }))
    expect(onClose).toHaveBeenCalledOnce()
    view.unmount()
    viewport.height = 680
    viewport.dispatchEvent(new Event('resize'))
    expect(dialog.style.height).toBe('380px')
    expect(showModal).toHaveBeenCalledOnce()
    expect(close).toHaveBeenCalledOnce()
  })

  it('uses the shared close action for More, cancel and Android back', () => {
    html.dataset.native = 'true'
    html.dataset.nativeAndroid = 'true'
    registerNativeBackNavigation()
    const onClose = vi.fn()
    render(<NativeMoreSheet onClose={onClose}>Settings</NativeMoreSheet>)
    const dialog = screen.getByRole('dialog', { name: 'More' })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    back.press()
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('keeps the original portal outside Android', () => {
    render(<NativeMoreSheet onClose={vi.fn()}>Settings</NativeMoreSheet>)
    expect(screen.getByRole('dialog', { name: 'More' }).tagName).toBe('DIV')
    expect(document.querySelector('dialog')).toBeNull()
  })
})
