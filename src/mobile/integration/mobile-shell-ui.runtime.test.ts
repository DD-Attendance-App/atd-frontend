import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getMobileShellUi, MOBILE_SHELL_MAX_WIDTH_PX } from './mobile-shell-ui'

vi.mock('../../lib/platform', () => ({
  isNativeApp: () => false,
}))

describe('mobile-shell-ui', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === `(max-width: ${MOBILE_SHELL_MAX_WIDTH_PX}px)`,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses mobile shell on narrow web viewports without data-native', () => {
    expect(getMobileShellUi()).toBe(true)
    expect(document.documentElement.getAttribute('data-native')).not.toBe('true')
  })
})