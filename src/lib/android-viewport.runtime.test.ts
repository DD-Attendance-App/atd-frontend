import { describe, expect, it, vi } from 'vitest'
import { applyAndroidViewportMeta, createAndroidShellHeightLock } from './android-viewport'

describe('Android viewport lock', () => {
  it('switches interactive-widget to overlays-content without touching other tokens', () => {
    document.head.innerHTML = '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />'
    applyAndroidViewportMeta(document)
    const content = document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? ''
    expect(content).toContain('viewport-fit=cover')
    expect(content).toContain('interactive-widget=overlays-content')
    expect(content).not.toContain('resizes-content')
  })

  it('ratchets shell height up and ignores IME shrink', () => {
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
    const vv = { height: 800, addEventListener() {}, removeEventListener() {} }
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: vv })

    const lock = createAndroidShellHeightLock(window)
    expect(document.documentElement.style.getPropertyValue('--android-shell-h')).toBe('800px')

    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 500 })
    vv.height = 500
    lock.apply()
    expect(document.documentElement.style.getPropertyValue('--android-shell-h')).toBe('800px')

    lock.dispose()
  })

  it('re-applies height after orientation reset', () => {
    vi.useFakeTimers()
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 700 })
    const vv = { height: 700, addEventListener() {}, removeEventListener() {} }
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: vv })
    const lock = createAndroidShellHeightLock(window)
    lock.resetFloor()
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 640 })
    vv.height = 640
    window.dispatchEvent(new Event('orientationchange'))
    vi.advanceTimersByTime(150)
    expect(document.documentElement.style.getPropertyValue('--android-shell-h')).toBe('640px')
    lock.dispose()
    vi.useRealTimers()
  })
})
